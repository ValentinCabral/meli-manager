// El mismo cálculo que trueno.blood, en JavaScript y línea por línea, para compararlos en vivo.
// Usa los mismos datos, en la misma memoria, y tiene que dar la misma imagen.
const Gemelo=(()=>{
  const sat=x=>x<0?0:x>1?1:x, tri=x=>Math.abs((x-Math.trunc(x))*4-2)-1;
  function frame(a,b,out,C){
    const n=a.length/2,w=C[15],h=C[16],trash=w*h*2;
    out.fill(0);
    const step=C[17]*4,old=C[18],now=C[19],k=1/8192,mix=C[0],moving=mix>0,swirl=C[28]*4*mix*(1-mix),t=C[1];
    const m0=C[2],m1=C[3],m2=C[4],m3=C[5],m4=C[6],m5=C[7],m6=C[8],m7=C[9],m8=C[10],dist=C[11],focal=C[12],cx=C[13],cy=C[14];
    const shock=C[27]>0,sx=C[23],sy=C[24],sr=C[25],sw=1/Math.max(1,C[26]),sk=C[27],wO=C[20],wN=C[21],wX=C[22];
    let done=0;
    for(let i=0;i+4<=n;i+=step){
      const light=i<old?wO:i<now?wN:wX,plane=i>=old&&i<now?w*h:0;
      if(!(light>0))continue;
      let e=0;
      if(moving){const q=sat(mix*1.6-.6*i/n);e=q*q*(3-2*q)}
      for(let j=i;j<i+4;j++){
        const p=a[j];let x=(p&65535)-32768,y=(p>>>16)-32768,z=a[n+j]-32768;
        if(moving){const q=b[j];x+=((q&65535)-32768-x)*e;y+=((q>>>16)-32768-y)*e;z+=(b[n+j]-32768-z)*e}
        x*=k;y*=k;z*=k;
        if(moving){
          const u=x+swirl*tri(y*.55+z*.31+8+t*.05),v=y+swirl*tri(x*.47+z*.53+8.3+t*.04);
          z+=swirl*tri(x*.61-y*.43+8.6);x=u;y=v;
        }
        const d=dist-(m6*x+m7*y+m8*z),inv=focal/(d>.05?d:.05);
        let px=cx+(m0*x+m1*y+m2*z)*inv,py=cy-(m3*x+m4*y+m5*z)*inv;
        if(shock){
          const dx=px-sx,dy=py-sy,r=Math.sqrt(dx*dx+dy*dy+1);let g=1-Math.abs(r-sr)*sw;
          if(g>0){g=g*g*sk/r;px+=dx*g;py+=dy*g}
        }
        out[px>=0&&px<w&&py>=0&&py<h?(py|0)*w+(px|0)+plane:trash]+=light;
      }
      done+=4;
    }
    return done;
  }
  function near(la,lo,mi,lat,lon,km,hours){
    hours.fill(0);
    const q=Math.cos(lat*Math.PI/180),a0=(lat+60)/.02,o0=(lon+140)/.02,r=km/111.2/.02,r2=r*r;let hits=0;
    for(let i=0,n=la.length;i<n;i++){const dy=la[i]-a0,dx=(lo[i]-o0)*q;if(dx*dx+dy*dy<=r2){hits++;hours[mi[i]/60|0]++}}
    return hits;
  }
  return {frame,near};
})();
