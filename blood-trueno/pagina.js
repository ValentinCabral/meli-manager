{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const nf=new Intl.NumberFormat('es-AR'),d1=new Intl.NumberFormat('es-AR',{maximumFractionDigits:1,minimumFractionDigits:1});
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const TOTAL=3183409,MIN=4320;

// Cada escena: fondo, tinta de poca y mucha densidad, rayos recientes, color del texto, exposición,
// brillo, luz de los rayos que todavía no cayeron, cámara (giro, inclinación, distancia, zoom).
const S=[
 {bg:'#1d1a3a',lo:'#6a5cff',hi:'#fff3e0',new:'#ffffff',fg:'#ffffff',ex:.42,glow:1,next:1,cam:[0,0,3.6,1.0]},
 {bg:'#0b2e36',lo:'#1fa79a',hi:'#eaffd0',new:'#ffe066',fg:'#f1fff4',ex:.62,glow:.9,next:.16,cam:[-.08,-.12,3.6,1.18]},
 {bg:'#ff5c3f',lo:'#a3164b',hi:'#250733',new:'#ffffff',fg:'#250733',ex:.50,glow:0,next:.10,cam:[0,0,3.6,1.0]},
 {bg:'#43123f',lo:'#ff4d84',hi:'#ffe9b8',new:'#ffffff',fg:'#ffeedd',ex:.40,glow:.8,next:1,cam:[.55,.34,3.8,.98]},
 {bg:'#ffd23f',lo:'#ff7a2f',hi:'#1b1464',new:'#e0144c',fg:'#1b1464',ex:.40,glow:0,next:1,cam:[0,0,3.6,1.12]},
 {bg:'#d9d3ff',lo:'#6f4dff',hi:'#150a4a',new:'#ff4a2b',fg:'#150a4a',ex:.36,glow:0,next:1,cam:[-.5,.30,3.8,.92]},
 {bg:'#1d1a3a',lo:'#6a5cff',hi:'#fff3e0',new:'#ffd23f',fg:'#ffffff',ex:.62,glow:.8,next:.16,cam:[0,0,3.6,1.02]},
].map(s=>({...s,...Object.fromEntries(['bg','lo','hi','new'].map(k=>[k,rgb(s[k])]))}));
const TAGS=[
 [3,1.5,-.58,.5,'28 dic'],[3,1.5,0,.5,'29 dic'],[3,1.5,.58,.5,'30 dic'],
 [4,0,.74,0,'Mediodía'],[4,1.36,0,0,'18 h'],[4,0,-.88,0,'Medianoche'],[4,-.66,0,0,'6 h'],
 [5,-1.25,-.76,.5,'Más tenues'],[5,1.6,-.76,.5,'Más brillantes'],
].map(([k,x,y,z,t])=>{const el=document.createElement('span');el.className='tag';el.textContent=t;document.body.append(el);return{k,p:[x,y,z],el}});
const CITIES=[['Buenos Aires',-34.6,-58.4],['Córdoba',-31.4,-64.2],['Salta',-24.8,-65.4],['Posadas',-27.4,-55.9],['São Paulo',-23.5,-46.6],['Lima',-12.05,-77.04]];

const cv=$('#gl'),ov=$('#over'),o2=ov.getContext('2d');
const gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
const fail=t=>{$('#ltext').textContent=t;$('#load').style.opacity=1};

// ── Carga ────────────────────────────────────────────────────────────────────────────────────
const bar=(x,t)=>{$('#lbar').style.transform=`scaleX(${x})`;if(t)$('#ltext').textContent=t};
async function bytes(url,size,on){
  const r=await fetch(url);if(!r.ok)throw new Error('no se pudo bajar '+url);
  if(!r.body)return r.arrayBuffer();
  const rd=r.body.getReader(),parts=[];let n=0;
  for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;on(Math.min(1,n/size))}
  const out=new Uint8Array(n);let at=0;for(const p of parts){out.set(p,at);at+=p.length}return out.buffer;
}
const K=clamp((navigator.hardwareConcurrency||4)-1,1,4),phone=Math.min(innerWidth,innerHeight)<560;
const half=phone?2:1;               // en el teléfono, uno de cada dos: entra mejor en su memoria
const pool=[],waits=new Map();
const all=(msg,op)=>Promise.all(pool.map(w=>new Promise((ok,no)=>{w.on={...w.on,[op]:ok,error:d=>no(new Error(d.text))};w.postMessage(typeof msg==='function'?msg(w):msg)})));

async function load(){
  if(!gl)throw new Error('Este navegador no tiene WebGL 2');
  const [data,wasm,coast,...js]=await Promise.all([
    bytes('rayos.txt',7853768,x=>bar(x*.7,`Bajando ${nf.format(Math.round(x*TOTAL))} rayos`)).then(b=>{const s=atob(new TextDecoder().decode(b)),o=new Uint8Array(s.length);for(let i=0;i<o.length;i++)o[i]=s.charCodeAt(i);return o.buffer}),
    fetch('trueno.wasm').then(r=>{if(!r.ok)throw new Error('no se pudo bajar el motor');return r.arrayBuffer()}).then(b=>WebAssembly.compile(b)),
    fetch('costas.txt').then(r=>r.text()),fetch('gemelo.js').then(r=>r.text()),fetch('motor.js').then(r=>r.text())]);
  counts=new Uint16Array(data.slice(4,4+MIN*2));
  const url=URL.createObjectURL(new Blob(js,{type:'text/javascript'}));
  for(let i=0;i<K;i++){const w=new Worker(url);w.i=i;w.on={};w.onerror=()=>fail('El motor no pudo arrancar en este navegador');w.onmessage=({data:d})=>w.on[d.op]?.(d);pool.push(w)}
  bar(.72,'Descomprimiendo');
  await all(w=>({op:'start',wasm,data,keep:K*half,phase:w.i}),'ready');
  for(let k=0;k<7;k++){bar(.76+k*.035,'Ubicando cada rayo');await all({op:'form',kind:k},'form')}
  bar(1);initLines(coast);
  if(half>1)$('#all').textContent='Tu pantalla muestra uno de cada dos: cada punto es un rayo.';
}
let counts;

// ── Dibujo ───────────────────────────────────────────────────────────────────────────────────
const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.linkProgram(p);
  const u={};for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i--;){const n=gl.getActiveUniform(p,i).name;u[n.replace('[0]','')]=gl.getUniformLocation(p,n)}return{p,u}};
const QUAD='out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0,1);}';
let P0,P1,P2,PL,vao,lines,nLines=0,tex=[],T0,T1,T2,W=0,H=0,dw=0,dh=0,cw=0,ch=0,dpr=1;
function initGL(){
  // Suma las imágenes de todos los núcleos y las pasa a una escala visible.
  P0=prog(QUAD,`uniform sampler2D t[4];uniform int k,h;uniform float ex;out vec4 c;
  void main(){ivec2 p=ivec2(gl_FragCoord.xy);p.y=h-1-p.y;vec2 s=vec2(0);
  s+=vec2(texelFetch(t[0],p,0).r,texelFetch(t[0],p+ivec2(0,h),0).r);
  if(k>1)s+=vec2(texelFetch(t[1],p,0).r,texelFetch(t[1],p+ivec2(0,h),0).r);
  if(k>2)s+=vec2(texelFetch(t[2],p,0).r,texelFetch(t[2],p+ivec2(0,h),0).r);
  if(k>3)s+=vec2(texelFetch(t[3],p,0).r,texelFetch(t[3],p+ivec2(0,h),0).r);
  s*=ex;c=vec4(log(1.+s*2.2)/log(1.+vec2(90.)),0,1);}`);
  P1=prog(QUAD,`in vec2 uv;uniform sampler2D t;uniform vec2 d;out vec4 c;
  void main(){vec4 s=texture(t,uv)*.2;for(int i=1;i<5;i++){float w=.2*exp(-float(i*i)/7.);s+=(texture(t,uv+d*float(i))+texture(t,uv-d*float(i)))*w;}c=s/.95;}`);
  P2=prog(QUAD,`in vec2 uv;uniform sampler2D t,b;uniform vec3 bg,lo,hi,nw;uniform float glow,flash,halo,time;uniform vec3 ball;uniform vec2 res;out vec4 c;
  void main(){vec2 s=clamp(texture(t,uv).rg,0.,1.),g=texture(b,uv).rg;
  vec2 q=gl_FragCoord.xy/res;vec3 k=bg;
  float r=length(gl_FragCoord.xy-ball.xy)/ball.z;
  k=mix(k,mix(bg*.62,bg*1.25,smoothstep(1.,.1,length((gl_FragCoord.xy-ball.xy)/ball.z-vec2(-.35,.4))*.62)),halo*step(r,1.));
  k+=lo*halo*.55*exp(-abs(r-1.)*(r<1.?14.:7.));
  k*=1.-.16*(1.-q.y)*glow;
  k+=glow*(lo*g.r*.62+nw*g.g*1.15);
  float a=smoothstep(0.,.16,s.r);k=mix(k,mix(lo,hi,smoothstep(.10,.92,s.r)),a*min(1.,.35+s.r*1.8));
  float f=smoothstep(0.,.22,max(s.g,g.g*(1.-glow)*.9));k=mix(k,nw,f);
  k=mix(k,vec3(1),flash);
  float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5);c=vec4(k+(n-.5)/255.,1);}`);
  // Contornos: la misma ubicación que usa Blood para el globo y los mapas.
  PL=prog(`layout(location=0)in vec2 ll;uniform mat3 R;uniform vec4 cam;uniform vec2 px;uniform int A,B;uniform float m;out float v;
  vec4 at(int k){vec2 q=vec2(ll.y,ll.x);
   if(k==1){float a=radians(q.x),o=radians(q.y+62.);return vec4(cos(a)*sin(o),sin(a),cos(a)*cos(o),1);}
   if(k==2)return vec4((q.y+62.5)*.0585*.8,(q.x+36.)*.0585,0,1);
   if(k==3)return vec4((q.y+70.)/42.,-.875,-(q.x+5.)/42.,.7);
   if(k==6)return vec4((q.y+75.)/48.,(q.x+3.)/48.,0,1);return vec4(0,0,0,0);}
  void main(){vec4 a=at(A),b=at(B);float e=smoothstep(0.,1.,m);vec3 p=mix(a.w>0.?a.xyz:b.xyz,b.w>0.?b.xyz:a.xyz,e);
   v=mix(a.w,b.w,smoothstep(.0,1.,m));if(m>0.&&(a.w==0.||b.w==0.))v*=v;
   vec3 q=R*p;float w=max(cam.x-q.z,.05);
   float ga=float(A==1)*(1.-e)+float(B==1)*e;v*=mix(1.,smoothstep(.0,.3,q.z-.12),ga);
   gl_Position=vec4((cam.zw+q.xy*cam.y/w*vec2(1,-1))/px*vec2(2,-2)+vec2(-1,1),0,1);}`,
   `in float v;uniform vec3 col;out vec4 c;void main(){c=vec4(col,1)*v*.5;}`);
  vao=gl.createVertexArray();
}
function initLines(txt){
  const v=[];for(const l of txt.split(';')){const n=l.split(',');for(let i=2;i<n.length;i+=2)v.push(n[i-2]/100,n[i-1]/100,n[i]/100,n[i+1]/100)}
  lines=gl.createVertexArray();gl.bindVertexArray(lines);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);nLines=v.length/2;
}
const texture=(w,h,int,fmt,type,filter)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,int,w,h,0,fmt,type,null);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,filter],[gl.TEXTURE_MAG_FILTER,filter],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);return t};
const target=(w,h)=>{const t=texture(w,h,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,gl.LINEAR),f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h}};
const drop=o=>{if(!o)return;gl.deleteTexture(o.t);gl.deleteFramebuffer(o.f)};
function size(){
  cw=innerWidth;ch=innerHeight;dpr=Math.min(devicePixelRatio||1,2);
  cv.width=ov.width=Math.round(cw*dpr);cv.height=ov.height=Math.round(ch*dpr);
  const k=Math.min(dpr,Math.sqrt(860000/(cw*ch)));W=Math.round(cw*k);H=Math.round(ch*k);
  drawLine();
}
function targets(w,h){
  dw=w;dh=h;tex.forEach(t=>gl.deleteTexture(t));tex=pool.map(()=>texture(w,h*2,gl.R32F,gl.RED,gl.FLOAT,gl.NEAREST));
  drop(T0);drop(T1);drop(T2);T0=target(w,h);T1=target(w>>2,h>>2);T2=target(w>>2,h>>2);
}
function pass(P,to,set){gl.useProgram(P.p);gl.bindFramebuffer(gl.FRAMEBUFFER,to?to.f:null);gl.viewport(0,0,to?to.w:cv.width,to?to.h:cv.height);set(P.u);gl.drawArrays(gl.TRIANGLES,0,3)}
const bind=(i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)};
function paint(outs,V){
  if(V.w!==dw||V.h!==dh)targets(V.w,V.h);
  gl.bindVertexArray(vao);gl.disable(gl.BLEND);
  outs.forEach((o,i)=>{bind(i,tex[i]);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,V.w,V.h*2,gl.RED,gl.FLOAT,new Float32Array(o,0,V.w*V.h*2))});
  // La luz por píxel depende de cuántos píxeles haya.
  const ex=V.st.ex*(V.w*V.h/520000);
  pass(P0,T0,u=>{gl.uniform1iv(u.t,[0,1,2,3].map(i=>Math.min(i,outs.length-1)));gl.uniform1i(u.k,outs.length);gl.uniform1i(u.h,V.h);gl.uniform1f(u.ex,ex)});
  bind(0,T0.t);pass(P1,T1,u=>{gl.uniform1i(u.t,0);gl.uniform2f(u.d,1.6/T1.w,0)});
  bind(0,T1.t);pass(P1,T2,u=>{gl.uniform1i(u.t,0);gl.uniform2f(u.d,0,1.6/T1.h)});
  bind(0,T0.t);bind(1,T2.t);
  const s=cv.width/V.w;
  pass(P2,null,u=>{gl.uniform1i(u.t,0);gl.uniform1i(u.b,1);gl.uniform3fv(u.bg,V.st.bg);gl.uniform3fv(u.lo,V.st.lo);gl.uniform3fv(u.hi,V.st.hi);gl.uniform3fv(u.nw,V.st.new);
    gl.uniform1f(u.glow,V.st.glow);gl.uniform1f(u.flash,V.flash);gl.uniform1f(u.halo,V.globe);gl.uniform2f(u.res,cv.width,cv.height);
    // Contorno exacto de una esfera de radio 1 vista desde `dist`.
    gl.uniform3f(u.ball,V.cx*s,cv.height-V.cy*s,V.focal/Math.sqrt(V.dist*V.dist-1)*s)});
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(PL.p);gl.bindVertexArray(lines);const u=PL.u,m=V.rot;
  gl.uniformMatrix3fv(u.R,false,[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]]);gl.uniform4f(u.cam,V.dist,V.focal,V.cx,V.cy);gl.uniform2f(u.px,V.w,V.h);
  gl.uniform1i(u.A,V.a);gl.uniform1i(u.B,V.b);gl.uniform1f(u.m,V.mix);gl.uniform3fv(u.col,V.st.fgc);gl.drawArrays(gl.LINES,0,nLines);
}

// ── Estado ───────────────────────────────────────────────────────────────────────────────────
const secs=$$('section'),decks=secs.map(s=>s.firstElementChild),heads=secs.map(s=>s.querySelector('h1,h2'));
let minute=0,playing=!calm,yaw=0,pitch=0,vy=0,drag=null,shock=null,flash=0,step=1,js=false,race=null,spot={lat:-34.6,lon:-58.4,name:'Buenos Aires'},lastV=null,fps=60;
const SMALL={4:.84,6:.80};        // en el teléfono, estas figuras van más chicas
const FG=S.map(s=>rgb(s.fg));
function view(now){
  const y=scrollY/(innerHeight*2.2),last=S.length-1,p=clamp(y,0,last);
  let a=Math.min(last,Math.floor(p)),f=p-a,m=clamp((f-.42)/.58);if(a===last)m=0;
  let b=Math.min(last,a+1);
  if(race){a=6;b=1;m=.5+.46*Math.sin((now-race.t0)/700-1.4)}
  const e=ease(m),s=S[a],t=S[b],st={};
  for(const k of['bg','lo','hi','new'])st[k]=s[k].map((x,i)=>mix(x,t[k][i],e));
  for(const k of['ex','glow','next'])st[k]=mix(s[k],t[k],e);
  st.fgc=FG[a].map((x,i)=>mix(x,FG[b][i],e));
  const wide=cw>760,g=mix(+(a===1),+(b===1),e);
  const sway=calm?0:1,big=(k,z)=>k===6||k===2?0:z;
  const cam=s.cam.map((x,i)=>mix(x,t.cam[i],e));
  const free=mix(big(a,1),big(b,1),e);
  const cy=cam[0]+free*(yaw+sway*Math.sin(now/5200)*.22),cp=cam[1]+free*(pitch+sway*Math.sin(now/7100)*.05);
  const [sy,ky]=[Math.sin(cy),Math.cos(cy)],[sp,kp]=[Math.sin(cp),Math.cos(cp)];
  const rot=[ky,0,sy, sp*sy,kp,-sp*ky, -kp*sy,sp,kp*ky];
  const fit=wide?Math.min(H*.80,W*.52):Math.min(H*.50,W*.92);
  const dist=cam[2],focal=fit/2.5*dist*cam[3]*(wide?1:mix(SMALL[a]||1,SMALL[b]||1,e)),shift=wide?mix(a===0?.66:.68,b===0?.66:.68,e):.5;
  return{w:W,h:H,a,b,mix:m,st,rot,dist,focal,cx:W*shift,cy:H*(wide?.47:mix(a===6?.23:.30,b===6?.23:.30,e)),globe:g,p,f,flash,now};
}
function control(V,now){
  const c=new Float32Array(32);c[0]=V.mix;c[1]=now/1000;c.set(V.rot,2);c[11]=V.dist;c[12]=V.focal;c[13]=V.cx;c[14]=V.cy;c[15]=V.w;c[16]=V.h;
  const k=race?1:step;c[17]=k;const l=k*half;c[20]=l;c[21]=l*3;c[22]=l*V.st.next;c[28]=calm?0:.34;
  if(shock&&!calm){const a=(now-shock.t)/1000,q=V.w/cw;if(a>2)shock=null;else{c[23]=shock.x*q;c[24]=shock.y*q;c[25]=(60+a*620*Math.exp(-a*.3))*q;c[26]=170*q;c[27]=88*q*Math.exp(-a*1.6)}}
  return c;
}

// ── Cuadro ───────────────────────────────────────────────────────────────────────────────────
let busy=false,backs=[],frameId=0,prev=0,ema=0,shown=0;
function tick(now){
  requestAnimationFrame(tick);
  if(busy||document.hidden)return;
  const dt=Math.min(.1,(now-prev)/1000)||.016;prev=now;fps=mix(fps,1/dt,.08);
  const foot=$('footer').getBoundingClientRect().top<innerHeight*.75;document.documentElement.classList.toggle('foot',foot);
  if(foot&&$('footer').getBoundingClientRect().top<=0)return;
  if(playing&&!drag?.line)minute=(minute+dt*54)%MIN;
  if(!drag){yaw=yaw*(1-dt*.5)+vy*dt;vy*=1-Math.min(1,dt*3);pitch*=1-dt*.6}
  flash*=Math.exp(-dt*5);
  const V=view(now),ctl=control(V,now),to=Math.floor(minute)+1,from=Math.max(0,to-22);
  busy=true;let left=pool.length,ms=0,n=0;const outs=[],id=++frameId,engine=js;
  pool.forEach((w,i)=>{w.on.frame=d=>{
    outs[i]=d.out;ms=Math.max(ms,d.ms);n+=d.n;
    if(--left)return;
    paint(outs,V);overlay(V,now);backs=outs;busy=false;
    ema=ema?mix(ema,ms,.12):ms;shown=n;
    if(race)race.log[engine?1:0].push(ms);
    else tune(ms,V);
  };w.postMessage({op:'frame',id,a:V.a,b:V.b,from,to,ctl,js:engine,back:backs[i]},backs[i]?[backs[i]]:[])});
  text(V);sound(to,V);
}
// Si el equipo no llega, dibuja uno de cada dos, tres o cuatro rayos. Si le sobra, los vuelve a poner.
let calmFrames=0;
function tune(ms){
  if(ms>26&&step<6){if(++calmFrames>5){step++;calmFrames=0}}
  else if(step>1&&ms*step/(step-1)<17){if(--calmFrames<-20){step--;calmFrames=0}}
  else calmFrames=0;
}
let fgNow=-1;
function text(V){
  const d=race?6:V.mix>.5?V.b:V.a;
  if(d!==fgNow){fgNow=d;document.documentElement.style.setProperty('--fg',S[d].fg.startsWith?S[d].fg:'#fff');document.documentElement.style.setProperty('--bg','#'+S[d].bg.map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join(''));drawLine();if(d===6)ask()}
  decks.forEach((el,i)=>{
    const k=V.p-i,o=race?+(i===6):i===6?ease(clamp((k+.32)/.2)):ease(clamp((k+.28)/.2))*(1-ease(clamp((k-.44)/.16)));
    el.style.setProperty('--o',o.toFixed(3));el.style.visibility=o<.01?'hidden':'visible';
    if(k<0&&o>.01)el.style.transform=`translateY(${k*1.7*innerHeight}px)`;else el.style.transform='';
    if(o>.01)heads[i].style.setProperty('--w',calm?100:(i===0?mix(150,92,ease(clamp((V.now-born)/1600)))+flash*70+Math.max(0,k)*70:mix(50,i===6?92:104,ease(clamp((k+.3)/.34)))+Math.max(0,k)*34).toFixed(1));
  });
}
const DAYS=['28','29','30'];
const stamp=m=>`${DAYS[Math.floor(m/1440)]} dic, ${String(Math.floor(m/60)%24).padStart(2,'0')}:${String(Math.floor(m)%60).padStart(2,'0')}`;

function overlay(V,now){
  o2.setTransform(dpr,0,0,dpr,0,0);o2.clearRect(0,0,cw,ch);const q=cw/V.w;
  const pr=p=>{const m=V.rot,z=V.dist-(m[6]*p[0]+m[7]*p[1]+m[8]*p[2]),i=V.focal/z;return[(V.cx+(m[0]*p[0]+m[1]*p[1]+m[2]*p[2])*i)*q,(V.cy-(m[3]*p[0]+m[4]*p[1]+m[5]*p[2])*i)*q]};
  for(const t of TAGS){const o=t.k===V.a?1-clamp(V.mix*5):t.k===V.b?clamp(V.mix*5-4):0;t.el.style.opacity=o;if(o){const[x,y]=pr(t.p),w=t.el.offsetWidth;t.el.style.transform=`translate(${clamp(x-w/2,8,cw-w-8)}px,${y-8}px)`}}
  if(shock?.bolt){const a=(now-shock.t)/1000;if(a<.9){o2.strokeStyle='#fff';o2.lineJoin='round';o2.globalAlpha=(1-a/.9)**.6;for(const l of shock.bolt){o2.lineWidth=l.w*(1-a);o2.beginPath();l.p.forEach(([x,y],i)=>i?o2.lineTo(x,y):o2.moveTo(x,y));o2.stroke()}o2.globalAlpha=1}}
  const lab=V.a===6?1-clamp(V.mix*4):V.b===6?clamp(V.mix*4-3):0;
  if(lab>0&&!race){
    const[x,y]=pr([(spot.lon+75)/48,(spot.lat+3)/48,0]),r=200/111.2/48*V.focal/V.dist*q;
    o2.globalAlpha=lab;o2.strokeStyle='#ffd23f';o2.lineWidth=2.5;o2.beginPath();o2.ellipse(x,y,r/Math.cos(spot.lat*Math.PI/180),r,0,0,7);o2.stroke();
    if(!calm){const k=now/1400%1;o2.globalAlpha=lab*(1-k);o2.beginPath();o2.ellipse(x,y,r*(1+k)/Math.cos(spot.lat*Math.PI/180),r*(1+k),0,0,7);o2.stroke()}o2.globalAlpha=1;
  }
  lastV=V;
  if(now-hud>250){hud=now;$('#lcount').textContent=nf.format(Math.min(TOTAL,shown))+' rayos';$('#lms').textContent=`${d1.format(ema)} ms por cuadro, ${js?'JavaScript':'Blood'}`;$('#clock').textContent=stamp(minute);const l=$('#line');l.setAttribute('aria-valuenow',Math.floor(minute));l.setAttribute('aria-valuetext',stamp(minute))}
  drawLine();
}
let hud=0,born=0,wave=null,waveKey='';
function drawLine(){
  if(!counts)return;const c=$('#line'),w=c.clientWidth,h=c.clientHeight;if(!w)return;
  const key=w+'|'+dpr+'|'+fgNow,fg=S[Math.max(0,fgNow)].fg;
  if(key!==waveKey){waveKey=key;wave=[.38,1].map(a=>{const k=document.createElement('canvas');k.width=w*dpr;k.height=h*dpr;const x=k.getContext('2d');x.scale(dpr,dpr);x.fillStyle=fg;x.globalAlpha=a;for(let i=0;i<w;i+=2){let s=0,n=0;for(let m=Math.floor(i/w*MIN);m<(i+2)/w*MIN&&m<MIN;m++){s+=counts[m];n++}const v=s/n/2614*(h-4);x.fillRect(i,h-v,1.4,v)}return k});c.width=w*dpr;c.height=h*dpr}
  const x=c.getContext('2d'),at=minute/MIN*c.width;x.clearRect(0,0,c.width,c.height);x.drawImage(wave[0],0,0);
  if(at>=1)x.drawImage(wave[1],0,0,at,c.height,0,0,at,c.height);x.fillStyle=fg;x.fillRect(at-dpr,0,2*dpr,c.height);
}

// ── Controles ────────────────────────────────────────────────────────────────────────────────
const ICON={play:'<svg viewBox="0 0 18 18"><path d="M4 2l12 7-12 7z"/></svg>',pause:'<svg viewBox="0 0 18 18"><path d="M3 2h4v14H3zM11 2h4v14h-4z"/></svg>',on:'<svg viewBox="0 0 18 18"><path d="M1 6h4l5-4v14l-5-4H1zM12 5h2v8h-2zM15 2h2v14h-2z"/></svg>',off:'<svg viewBox="0 0 18 18"><path d="M1 6h4l5-4v14l-5-4H1zM12 8h5v2h-5z"/></svg>'};
const setPlay=v=>{playing=v;$('#play').innerHTML=v?ICON.pause:ICON.play;$('#play').setAttribute('aria-label',v?'Pausar el tiempo':'Seguir el tiempo')};
function controls(){
  setPlay(playing);$('#play').onclick=()=>setPlay(!playing);
  $('#snd').innerHTML=ICON.off;$('#snd').onclick=toggleSound;
  $('#again').onclick=()=>scrollTo({top:0,behavior:calm?'auto':'smooth'});
  const l=$('#line'),seek=v=>{const r=l.getBoundingClientRect();minute=clamp((v.clientX-r.left)/r.width,0,.9999)*MIN;if(!playing)hud=0};
  l.onpointerdown=v=>{l.setPointerCapture(v.pointerId);drag={line:1};seek(v)};l.onpointermove=v=>drag?.line&&seek(v);l.onpointerup=l.onpointercancel=()=>drag=null;
  l.onkeydown=v=>{const k={ArrowRight:30,ArrowLeft:-30,PageUp:360,PageDown:-360}[v.key];if(k){minute=(minute+k+MIN)%MIN;v.preventDefault()}};
  cv.style.touchAction='pan-y';
  cv.onpointerdown=v=>{drag={x:v.clientX,y:v.clientY,x0:v.clientX,y0:v.clientY,t:performance.now()}};
  addEventListener('pointermove',v=>{if(!drag||drag.line)return;const dx=v.clientX-drag.x,dy=v.clientY-drag.y;drag.x=v.clientX;drag.y=v.clientY;yaw+=dx*.006;pitch=clamp(pitch+dy*.004,-.9,.9);vy=dx*.12});
  addEventListener('pointerup',v=>{const d=drag;if(!d||d.line)return;drag=null;if(Math.hypot(v.clientX-d.x0,v.clientY-d.y0)<8)tap(v.clientX,v.clientY)});
  addEventListener('pointercancel',()=>drag=null);addEventListener('resize',size);
  $('#cities').innerHTML=CITIES.map(([n],i)=>`<button data-i="${i}">${n}</button>`).join('');
  $('#cities').onclick=v=>{const i=v.target.dataset.i;if(i){const[n,lat,lon]=CITIES[i];spot={lat,lon,name:n};$('#cost').hidden=false;$('#bars').hidden=true;$('#lab').classList.remove('done');ask()}};
  $('#race').onclick=startRace;
}
function tap(x,y){
  const V=lastV;if(!V)return;
  if(V.a===6&&V.mix===0&&!race){const s=V.dist/V.focal*V.w/cw,lon=(x-V.cx*cw/V.w)*s*48-75,lat=-(y-V.cy*cw/V.w)*s*48-3;if(Math.abs(lat)<56&&lon>-139&&lon<-18){spot={lat,lon,name:null};ask()}}
  const bolt=[],go=(x0,y0,x1,y1,w,n)=>{const p=[[x0,y0]];for(let i=1;i<n;i++){const k=i/n;p.push([mix(x0,x1,k)+(Math.random()-.5)*70*Math.min(1,w/3),mix(y0,y1,k)+(Math.random()-.5)*14]);if(w>3&&Math.random()<.3){const[a,b]=p.at(-1);go(a,b,a+(Math.random()-.5)*300,b+60+Math.random()*150,1.4,7)}}p.push([x1,y1]);bolt.push({p,w})};
  if(!calm)go(x+(Math.random()-.5)*260,-10,x,y,5,Math.max(6,Math.round(y/32)));
  shock={x,y,t:performance.now(),bolt};flash=calm?0:.22;thunder();
}

// ── Consulta y carrera ───────────────────────────────────────────────────────────────────────
let asking=false,again=false;
async function ask(){
  if(asking){again=true;return}asking=true;
  const s=spot,r=await all({op:'near',lat:s.lat,lon:s.lon,km:200},'near');
  const n=r.reduce((a,d)=>a+d.n,0)*half,h=new Array(72).fill(0);r.forEach(d=>d.hours.forEach((x,i)=>h[i]+=x*half));
  $('#found').textContent=(half>1?'≈ ':'')+nf.format(n);
  $('#where').textContent=(n===1?'rayo':'rayos')+' a menos de 200 km de '+(s.name||`${d1.format(Math.abs(s.lat))}° ${s.lat<0?'S':'N'}, ${d1.format(Math.abs(s.lon))}° O`);
  $('#cost').textContent=`Tocá el mapa para buscar en otro lado. Blood revisó ${nf.format(r.length&&Math.min(TOTAL,shown*step))} en ${d1.format(Math.max(...r.map(d=>d.ms)))} ms.`;
  $$('#cities button').forEach((b,i)=>b.setAttribute('aria-pressed',CITIES[i][0]===s.name));
  const c=$('#hours'),w=c.clientWidth,k=c.clientHeight,x=c.getContext('2d'),top=Math.max(1,...h);c.width=w*dpr;c.height=k*dpr;x.scale(dpr,dpr);x.fillStyle='#ffd23f';
  h.forEach((v,i)=>{const y=v?Math.max(2,v/top*(k-2)):1;x.fillRect(i*w/72,k-y,w/72-1.5,y)});
  asking=false;if(again){again=false;ask()}
}
async function startRace(){
  if(race)return;const b=$('#race'),wait=t=>new Promise(r=>setTimeout(r,t));b.disabled=true;$('#bars').hidden=true;
  race={t0:performance.now(),log:[[],[]]};
  const med=a=>a.sort((x,y)=>x-y)[a.length>>1]||0;
  for(const side of[0,1]){js=!!side;ema=0;b.textContent=side?'Ahora JavaScript':'Primero Blood';await wait(2600);let g=0;while(race.log[side].length<6&&g++<20)await wait(300)}
  js=false;ema=0;const[x,y]=race.log.map(l=>med(l.slice(2)));race=null;b.disabled=false;b.textContent='Medir de nuevo';$('#cost').hidden=true;$('#lab').classList.add('done');$('#bars').hidden=false;
  const top=Math.max(x,y);[x,y].forEach((v,i)=>{$('#t'+i).textContent=d1.format(v)+' ms';$('#b'+i).style.width=v/top*100+'%'});
  const k=y/x;$('#verdict').textContent=k>1.05?`En tu equipo, Blood calcula cada cuadro ${d1.format(k)} veces más rápido.`:'En tu equipo dieron casi lo mismo.';
}

// ── Sonido: un chasquido por ráfaga de rayos y un trueno al tocar ────────────────────────────
let ac=null,noise,lastTo=0;
function toggleSound(){
  const b=$('#snd');
  if(ac){ac.close();ac=null;b.innerHTML=ICON.off;b.setAttribute('aria-pressed',false);b.setAttribute('aria-label','Activar sonido');return}
  try{ac=new(window.AudioContext||window.webkitAudioContext)();ac.resume().catch(()=>{});noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);const d=noise.getChannelData(0);let z=0;for(let i=0;i<d.length;i++){z=z*.72+(Math.random()*2-1)*.28;d[i]=z*2}
  b.innerHTML=ICON.on;b.setAttribute('aria-pressed',true);b.setAttribute('aria-label','Apagar sonido');thunder()}catch{ac=null}
}
function burst(f,q,g,dur,type='bandpass',pan=0){const t=ac.currentTime,s=ac.createBufferSource(),b=ac.createBiquadFilter(),v=ac.createGain(),p=ac.createStereoPanner();s.buffer=noise;b.type=type;b.frequency.setValueAtTime(f,t);if(type==='lowpass')b.frequency.exponentialRampToValueAtTime(55,t+dur);b.Q.value=q;v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.0001,t+dur);p.pan.value=pan;s.connect(b).connect(v).connect(p).connect(ac.destination);s.start(t,Math.random()*1.5,dur)}
const thunder=()=>{if(ac){burst(420,.4,.9,2.4,'lowpass');burst(2400,.6,.35,.12)}};
function sound(to){if(!ac||to===lastTo)return;lastTo=to;const n=counts[to-1]/2614;if(playing&&Math.random()<.25+n*.6)burst(500+Math.random()*2600,3,.02+n*.10,.04+Math.random()*.07,'bandpass',Math.random()*1.6-.8)}

// ── Arranque ─────────────────────────────────────────────────────────────────────────────────
load().then(()=>{initGL();size();controls();born=performance.now();document.documentElement.classList.add('on');requestAnimationFrame(tick);
  window.__trueno={state:()=>({step,ema,fps,shown,minute,K,race:!!race}),set:m=>{minute=m}};
}).catch(x=>fail('No se pudo abrir: '+(x.message||x)));
}
