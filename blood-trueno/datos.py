"""Baja tres días de rayos del satélite GOES-19 (NOAA, datos públicos) y arma rayos.txt (en base64).

Necesita: pip install aiohttp h5py numpy. Son unos 13.000 archivos (3 GB) y tarda minutos.
Formato: u32 cantidad, u16 rayos por minuto (4320) y, por rayo, un varint de 7 bits con la
diferencia de código de Morton (pasos de 0,02 grados) y 5 bits de energía.
"""
import base64,asyncio,aiohttp,io,re,sys,ssl,os,h5py,numpy as np
from concurrent.futures import ProcessPoolExecutor
B="https://noaa-goes19.s3.amazonaws.com/"
hours=[(d,h) for d in (362,363,364) for h in range(3 if d==362 else 0,24)]+[(365,h) for h in range(3)]
def parse(a):
    key,b=a
    f=h5py.File(io.BytesIO(b));u=lambda k:f[k][:].astype(np.uint16)
    lat=f['flash_lat'][:];lon=f['flash_lon'][:]
    en=u('flash_energy')*9.99996e-16+2.8515e-16
    s=re.search(r'_s2026(\d{3})(\d\d)(\d\d)(\d\d)',key);d,h,m,sec=map(int,s.groups())
    t0=((d-362)*24+h-3)*3600+m*60+sec
    o=f['flash_time_offset_of_first_event'];t=t0+u('flash_time_offset_of_first_event')*o.attrs['scale_factor'][0]+o.attrs['add_offset'][0]
    q=u('flash_quality_flag')==0
    return np.stack([t,lat,lon,en]).astype(np.float64)[:,q],len(q)
async def main():
    sem=asyncio.Semaphore(48);out=[]
    pool=ProcessPoolExecutor(4);loop=asyncio.get_running_loop()
    ctx=ssl.create_default_context()
    async with aiohttp.ClientSession(trust_env=True,connector=aiohttp.TCPConnector(limit=48,ssl=ctx)) as s:
        async def get(u,bin=True):
            for k in range(5):
                try:
                    async with sem,s.get(u) as r:
                        r.raise_for_status();return await (r.read() if bin else r.text())
                except Exception as e:
                    if k==4: raise
                    await asyncio.sleep(1+k)
        ls=await asyncio.gather(*[get(f"{B}?list-type=2&prefix=GLM-L2-LCFA/2026/{d}/{h:02d}/",False) for d,h in hours])
        keys=[k for x in ls for k in re.findall('<Key>([^<]*)',x)];print(len(keys),'archivos',flush=True)
        async def one(k): return await loop.run_in_executor(pool,parse,(k,await get(B+k)))
        out=await asyncio.gather(*[one(k) for k in keys])
    raw=sum(o[1] for o in out);a=np.concatenate([o[0] for o in out],1);a=a[:,np.argsort(a[0])]
    a=a[:,(a[0]>=0)&(a[0]<259200)];print('crudos',raw,'buenos',a.shape);return a
def empaquetar(t,la,lo,e):
    # Celdas de 0,1 grados activas en 20 o más horas distintas: ruido fijo del sensor.
    n0=len(t)
    c=((la+60)*10).astype(int)*2000+((lo+140)*10).astype(int);h=(t//3600).astype(int)
    u=np.unique(c.astype(np.int64)*100+h);cc,nh=np.unique(u//100,return_counts=True)
    bad=cc[nh>=20];near=np.unique(np.concatenate([bad+dy*2000+dx for dy in(-1,0,1) for dx in(-1,0,1)]))
    k=~np.isin(c,near);t,la,lo,e=t[k],la[k],lo[k],e[k];n=len(t);print('quitados',n0-n,'quedan',n)
    m=(t//60).astype(np.int64);qa=np.round((la+60)/.02).astype(np.int64);qo=np.round((lo+140)/.02).astype(np.int64)
    le=np.clip(np.round(np.log2(e*1e15)*2),0,31).astype(np.int64)
    def sp(x):
        x=(x|x<<8)&0xff00ff;x=(x|x<<4)&0xf0f0f0f;x=(x|x<<2)&0x33333333;return(x|x<<1)&0x55555555
    z=sp(qo)|sp(qa)<<1
    o=np.lexsort((z,m));m,z,le,qa,qo=m[o],z[o],le[o],qa[o],qo[o]
    d=np.diff(z,prepend=0);first=np.concatenate([[True],m[1:]!=m[:-1]]);d[first]=z[first]
    v=d*32+le   # varint de 7 bits
    out=[];L=np.ones(n,int)
    for s in(7,14,21,28,35):L+=(v>=1<<s)
    off=np.concatenate([[0],np.cumsum(L)]);b=np.zeros(off[-1],np.uint8)
    for i in range(6):
        s=L>i;b[off[:-1][s]+i]=((v[s]>>(7*i))&127)|((L[s]>i+1)*128)
    cnt=np.bincount(m,minlength=4320).astype('<u2')
    open('rayos.txt','wb').write(base64.b64encode(np.array([n],'<u4').tobytes()+cnt.tobytes()+b.tobytes()));print('MB',(4+8640+len(b))/1e6,'max/min',cnt.max(),cnt.argmax(),cnt.min())

if __name__=='__main__':empaquetar(*asyncio.run(main()))
