// Un núcleo del motor: guarda su parte de los rayos, y en cada cuadro la dibuja con Blood o con el
// gemelo en JavaScript. La página crea varios de estos.
let e,N,cap,P={},F=[],starts,keep,phase;
const mem=(T,p,n)=>new T(e.memory.buffer,p,n);
const alloc=b=>{const p=e.blood_alloc(b,16)>>>0;if(!p)throw new Error('sin memoria');return p};
let area=0;
onmessage=async({data:d})=>{
  try{
    if(d.op==='start'){
      e=(await WebAssembly.instantiate(d.wasm,{})).exports;({keep,phase}=d);
      const src=alloc(d.data.byteLength),len=d.data.byteLength;
      mem(Uint8Array,src,len).set(new Uint8Array(d.data));
      const total=new DataView(d.data).getUint32(0,true),max=Math.ceil(total/keep);
      for(const [k,b] of [['la',2],['lo',2],['mi',2],['en',1]])P[k]=alloc(max*b);
      P.st=alloc(4321*4);P.t=alloc(6000*4);P.c=alloc(128);P.h=alloc(288);
      N=e.trueno_decode(src,len,keep,phase,P.la,max,P.lo,max,P.mi,max,P.en,max,P.st,4321);
      cap=N+3&~3;starts=mem(Uint32Array,P.st,4321).slice();
      e.trueno_tables(P.lo,N,P.mi,N,P.en,N,P.t,6000);
      postMessage({op:'ready',n:N});
    }else if(d.op==='form'){
      const p=alloc(cap*8);mem(Uint32Array,p,cap*2).fill(0);
      e.trueno_formation(d.kind,keep,phase,P.la,N,P.lo,N,P.mi,N,P.en,N,P.t,6000,p,cap*2);
      F[d.kind]=p;postMessage({op:'form',kind:d.kind});
    }else if(d.op==='frame'){
      const c=d.ctl,size=c[15]*c[16]*2+2;
      if(size>area){P.o=alloc(size*4);area=size}
      c[18]=starts[d.from];c[19]=starts[d.to];
      mem(Float32Array,P.c,32).set(c);
      const a=F[d.a],b=F[d.b],t=performance.now();
      const n=d.js?Gemelo.frame(mem(Uint32Array,a,cap*2),mem(Uint32Array,b,cap*2),mem(Float32Array,P.o,size),mem(Float32Array,P.c,32))
                  :e.trueno_frame(a,cap*2,b,cap*2,P.o,size,P.c,32);
      const ms=performance.now()-t,out=d.back&&d.back.byteLength===size*4?new Float32Array(d.back):new Float32Array(size);
      out.set(mem(Float32Array,P.o,size));
      postMessage({op:'frame',id:d.id,n,ms,out:out.buffer},[out.buffer]);
    }else if(d.op==='near'){
      const t=performance.now();
      const n=d.js?Gemelo.near(mem(Int16Array,P.la,N),mem(Int16Array,P.lo,N),mem(Int16Array,P.mi,N),d.lat,d.lon,d.km,mem(Uint32Array,P.h,72))
                  :e.trueno_near(P.la,N,P.lo,N,P.mi,N,d.lat,d.lon,d.km,P.h,72);
      const ms=performance.now()-t;
      postMessage({op:'near',id:d.id,n,ms,hours:mem(Uint32Array,P.h,72).slice()});
    }
  }catch(x){postMessage({op:'error',text:String(x&&x.message||x)})}
};
