// Análisis de la zancada. Entrada: puntos del cuerpo por fotograma. Sin DOM, para poder probarlo aparte.
const Gait=(()=>{
const D=180/Math.PI, med=a=>{const s=a.filter(Number.isFinite).sort((x,y)=>x-y);return s.length?(s[(s.length-1)>>1]+s[s.length>>1])/2:NaN};
const IDX={ear:[7,8],sh:[11,12],el:[13,14],wr:[15,16],hip:[23,24],kn:[25,26],an:[27,28],he:[29,30],to:[31,32]};
const KEYS=Object.keys(IDX), ARM=['sh','el','wr'], LEG=['kn','an','he','to'];
const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2], dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const rot=(p,c,deg)=>{const r=deg/D,x=p[0]-c[0],y=p[1]-c[1];return[c[0]+x*Math.cos(r)-y*Math.sin(r),c[1]+x*Math.sin(r)+y*Math.cos(r)]};

// raw: [ [ [x,y,vis]*33 ] | null ], asp = ancho/alto. Devuelve fotogramas {near,far} mirando siempre a la derecha.
function prepare(raw,asp,fps){
  const ok=raw.map(f=>!!f&&f[23][2]+f[24][2]>.9);
  const n=raw.length; let a=ok.indexOf(true), b=ok.lastIndexOf(true);
  if(a<0) return null;
  // el tramo continuo más largo (huecos de hasta 4 fotogramas se rellenan)
  let best=[0,-1],st=-1,last=-9;
  for(let i=a;i<=b;i++) if(ok[i]){ if(i-last>5) st=i; last=i; if(i-st>best[1]-best[0]) best=[st,i]; }
  [a,b]=best; if(b-a<12) return null;
  const F=[]; let prev=null;
  for(let i=a;i<=b;i++){
    let f=raw[i];
    if(!ok[i]){let p=i,q=i;while(!ok[p])p--;while(!ok[q])q++;const w=(i-p)/(q-p);f=raw[p].map((l,k)=>l.map((v,j)=>v*(1-w)+raw[q][k][j]*w));}
    F.push(f.map(l=>[l[0]*asp,l[1],l[2]]));
  }
  const dir=med(F.map(f=>(f[31][0]-f[29][0])+(f[32][0]-f[30][0])))>=0?1:-1;
  const near=dir>0?1:0;
  let P=F.map(f=>{const o={};for(const s of[0,1]){const g=o[s===near?'near':'far']={};for(const k of KEYS){const l=f[IDX[k][s]];g[k]=[l[0]*dir,l[1]];}}return o;});
  // piernas cambiadas de un fotograma a otro
  for(let i=1;i<P.length;i++){
    const p=P[i-1],pp=P[i-2]||p,c=P[i];
    const pred=(s,k)=>[p[s][k][0]*1.6-pp[s][k][0]*.6,p[s][k][1]*1.6-pp[s][k][1]*.6];
    let d=0,x=0;for(const k of LEG){d+=dist(c.near[k],pred('near',k))+dist(c.far[k],pred('far',k));x+=dist(c.far[k],pred('near',k))+dist(c.near[k],pred('far',k));}
    if(x<d*.45) for(const k of LEG){const t=c.near[k];c.near[k]=c.far[k];c.far[k]=t;}
  }
  const each=(fn)=>{P=P.map((f,i)=>{const o={};for(const s of['near','far']){o[s]={};for(const k of KEYS)o[s][k]=[0,1].map(j=>fn(i,s,k,j));}return o;});};
  const at=(i,s,k,j)=>P[Math.max(0,Math.min(P.length-1,i))][s][k][j];
  const mw=fps>=50?2:1; // mediana de 3 o 5 fotogramas contra saltos del detector
  each((i,s,k,j)=>{if(i<mw||i>=P.length-mw)return at(i,s,k,j);const q=[];for(let z=-mw;z<=mw;z++)q.push(at(i+z,s,k,j));return q.sort((x,y)=>x-y)[mw];});
  const w=fps>=50?2:4; each((i,s,k,j)=>(at(i-1,s,k,j)+w*at(i,s,k,j)+at(i+1,s,k,j))/(w+2));
  const L=med(P.map(f=>dist(f.near.hip,f.near.kn)))+med(P.map(f=>dist(f.near.kn,f.near.an)));
  const front=med(F.map(f=>Math.abs(f[11][0]-f[12][0])/Math.max(.001,dist(mid(f[11],f[12]),mid(f[23],f[24])))));
  return {P,L,dir,offset:a,front};
}
function angles(f){
  const n=f.near,H=mid(f.near.hip,f.far.hip),S=mid(f.near.sh,f.far.sh);
  const thigh=Math.atan2(n.kn[0]-n.hip[0],n.kn[1]-n.hip[1])*D, shank=Math.atan2(n.an[0]-n.kn[0],n.an[1]-n.kn[1])*D;
  const u=Math.atan2(n.el[0]-n.sh[0],n.el[1]-n.sh[1])*D, v=Math.atan2(n.wr[0]-n.el[0],n.wr[1]-n.el[1])*D;
  let bend=v-u; bend=((bend+540)%360)-180;
  return{trunk:Math.atan2(S[0]-H[0],H[1]-S[1])*D,thigh,shank,flex:thigh-shank,elbow:180-Math.abs(bend),bend,foot:Math.atan2(n.he[1]-n.to[1],n.to[0]-n.he[0])*D,ahead:n.an[0]-H[0]};
}
function peaks(s,gap,amp){const r=[];for(let i=1;i<s.length-1;i++){let ok=true;for(let j=Math.max(0,i-gap);j<=Math.min(s.length-1,i+gap)&&ok;j++)if(s[j]>s[i]||(s[j]===s[i]&&j<i))ok=false;if(ok&&s[i]>amp)r.push(i);}return r;}
const CT=[.03,.06]; // altura del pie (en largos de pierna) que cuenta como apoyado: calibrado con corredores 3D, tiende a dar un 10 % de más
function events(P,L,fps){
  const run={};
  for(const s of['near','far']){
    const x=P.map(f=>f[s].an[0]-(f.near.hip[0]+f.far.hip[0])/2), foot=P.map(f=>Math.max(f[s].he[1],f[s].to[1]));
    const g=Math.max(3,Math.round(fps*.2)), mx=peaks(x,g,.12*L), mn=peaks(x.map(v=>-v),g,.12*L), out=[];
    for(const p of mx){
      const q=mn.find(m=>m>p&&m-p<fps*.75); if(!q) continue;
      let gr=-1e9;for(let i=p;i<=q;i++)gr=Math.max(gr,foot[i]);
      let c=p;while(c<q&&foot[c]<gr-.05*L)c++;
      let t=q;while(t>c&&P[t][s].to[1]<gr-.07*L)t--;
      const cross=(f,i,j,h)=>{const d=j>i?1:-1;for(;i!==j;i+=d)if(f[i]>=h&&f[i+d]<h)return i+d*(f[i]-h)/(f[i]-f[i+d]);return j;},pkf=foot.indexOf(gr,p),tl=P.map(f=>f[s].to[1]);
      const cs=cross(foot,pkf,p,gr-CT[0]*L),tf=cross(tl,tl.indexOf(Math.max(...tl.slice(p,q+1)),p),q,gr-CT[1]*L); // tiempo de contacto
      if(t-c<2) continue;
      let fr=c;if(c>p){const h=gr-.05*L,a=foot[c-1],b=foot[c];fr=c-1+(b>a?(h-a)/(b-a):1);} // instante de contacto entre fotogramas
      let m=c;for(let i=c;i<=t;i++)if(Math.abs(x[i])<Math.abs(x[m]))m=i;
      out.push({p,c,fr,m,t,cs,tf,q});
    }
    run[s]={mx,mn,out};
  }
  let per=[];const span=q=>['mx','mn'].forEach(k=>run[q][k].forEach((v,i,a)=>{if(i)per.push(v-a[i-1]);}));span('near');if(per.length<3)span('far'); // la pierna cercana se ve mejor
  return {near:run.near.out,far:run.far.out,T:med(per)};
}
const REF={shank:8,flexC:[14,32],flexM:[34,54],trunk:[3,14],elbow:[60,112],push:-15,swing:85,osc:10,cad:165};
function analyse(raw,asp,fps,heightCm){
  const pr=prepare(raw,asp,fps); if(!pr) return{error:'cuerpo'};
  const {P,L}=pr, ev=events(P,L,fps);
  if(!Number.isFinite(ev.T)||!ev.near.length) return{error:pr.front>.55?'frontal':'zancada',front:pr.front};
  const cm=heightCm*.49/L, A=P.map(angles), T=Math.round(ev.T);
  // La pierna lejana queda tapada y el detector la confunde: si se aparta mucho de lo que hizo la cercana medio ciclo antes o después, se usa esa.
  {const h=ev.T/2,N=P.map(f=>LEG.map(k=>[f.near[k][0]-f.near.hip[0],f.near[k][1]-f.near.hip[1]]));
   P.forEach((f,i)=>{const c=[i-h,i+h].filter(x=>x>=0&&x<=P.length-1).map(x=>{const a=Math.floor(x),w=x-a,b=Math.min(P.length-1,a+1);return LEG.map((_,q)=>[0,1].map(j=>N[a][q][j]*(1-w)+N[b][q][j]*w+f.far.hip[j]));});
     if(!c.length)return;const m=c[0].map((p,q)=>c.length>1?mid(p,c[1][q]):p),d=Math.max(dist(m[0],f.far.kn),dist(m[1],f.far.an))/L,w=Math.max(0,Math.min(1,(d-.16)/.12));
     LEG.forEach((k,q)=>f.far[k]=[0,1].map(j=>f.far[k][j]*(1-w)+m[q][j]*w));});}
  const S=ev.near.map(e=>{let k=e.t;for(let i=e.t;i<Math.min(P.length,e.c+T);i++)if(A[i].flex>A[k].flex)k=i;return{...e,k,full:k>e.t+1&&k<P.length-1};});
  const full=S.filter(s=>s.full); if(!full.length) return{error:'zancada',front:pr.front};
  const m=(f)=>med(full.map(f)), peakStance=s=>{let v=-99;const q=Math.max(1,Math.round(fps*.035));for(let i=s.c;i<=s.t;i++){const z=[];for(let j=Math.max(s.c,i-q);j<=Math.min(s.t,i+q);j++)z.push(A[j].flex);v=Math.max(v,med(z));}return v;};
  const con=(s,k)=>{const a=Math.floor(s.fr),w=s.fr-a;return A[a][k]*(1-w)+(w?A[a+1][k]*w:0);};
  const osc=[];const com=P.map(f=>(f.near.hip[1]+f.far.hip[1]+f.near.sh[1]+f.far.sh[1])/4), W=Math.round(T/2);
  for(let i=0;i+W<P.length;i++){const a=com[i],b=com[i+W];let lo=1e9,hi=-1e9;for(let j=0;j<=W;j++){const v=com[i+j]-(a+(b-a)*j/W);lo=Math.min(lo,v);hi=Math.max(hi,v);}osc.push(hi-lo);}
  const v={cad:120*fps/ev.T,osc:med(osc)*cm,trunk:med(A.map(a=>a.trunk)),elbow:med(A.map(a=>a.elbow)),
    shank:m(s=>con(s,'shank')),ahead:m(s=>con(s,'ahead'))*cm,flexC:m(s=>con(s,'flex')),foot:m(s=>con(s,'foot')),
    flexM:m(peakStance),push:m(s=>A[s.t].thigh),swing:m(s=>A[s.k].flex),gct:med(ev.near.map(e=>e.tf-e.cs))/fps*1000};
  v.fly=ev.T/2/fps*1000-v.gct;
  // zancada representativa
  const pick=full.slice().sort((a,b)=>Math.abs(A[a.c].shank-v.shank)-Math.abs(A[b.c].shank-v.shank)+((b.c+T<P.length)-(a.c+T<P.length))*50)[0];
  const end=Math.min(P.length-1,pick.c+T);
  const st=grade(v,fps<45?3:0); // a 30 fps el aterrizaje es menos preciso: más margen
  // correcciones por fase, solo en lo que está fuera de rango
  const cl=(x,lo,hi)=>Math.min(hi,Math.max(lo,x)), ph=[pick.c,pick.m,pick.t,pick.k];
  const dl=ph.map((i,n)=>{const a=A[i],d={trunk:0,thigh:0,flex:0,elbow:0};
    if(st.trunk) d.trunk=cl(a.trunk,5,11)-a.trunk;
    if(st.elbow) d.elbow=cl(a.elbow,75,98)-a.elbow;
    if(n===0&&(st.shank||st.flexC)){const sh=st.shank?Math.min(a.shank,4):a.shank,fl=cl(a.flex,18,28);d.flex=fl-a.flex;d.thigh=sh+fl-a.thigh;}
    if(n===1&&st.flexM){const fl=cl(a.flex,38,48);d.flex=fl-a.flex;d.thigh=d.flex/2;}
    if(n===2&&st.push){d.thigh=Math.min(a.thigh,-19)-a.thigh;d.flex=Math.max(d.thigh*.9,8-a.flex);}
    if(n===3&&st.swing) d.flex=Math.max(a.flex,95)-a.flex;
    return d;});
  const span=end-pick.c+1, frames=[];
  for(let i=pick.c;i<=end;i++){
    let q=0;while(q<3&&i>=ph[q+1])q++;
    const i0=ph[q],i1=q<3?ph[q+1]:pick.c+T,w=(1-Math.cos(Math.PI*cl((i-i0)/Math.max(1,i1-i0),0,1)))/2,d={};
    for(const k in dl[0])d[k]=dl[q][k]*(1-w)+dl[(q+1)%4][k]*w;
    frames.push({you:P[i],fix:correct(P[i],A[i],d,i<=pick.t),ang:A[i]});
  }
  return{v,st,frames,phase:ph.map(i=>i-pick.c),src:ph.map(i=>i+pr.offset),dir:pr.dir,L,cm,fps,strides:full.length,front:pr.front,changed:dl.map(d=>Object.values(d).some(x=>Math.abs(x)>2))};
}
function correct(f,a,d,stance){
  const o=JSON.parse(JSON.stringify(f)),H=mid(f.near.hip,f.far.hip),n=o.near;
  for(const s of['near','far'])for(const k of['ear',...ARM])o[s][k]=rot(o[s][k],H,d.trunk);
  if(d.elbow){n.wr=rot(n.wr,n.el,a.bend>0?d.elbow:-d.elbow);}
  // rotar en pantalla (y hacia abajo): muslo adelante = giro negativo
  const all=['kn','an','he','to'];for(const k of all)n[k]=rot(n[k],n.hip,-d.thigh);
  for(const k of all.slice(1))n[k]=rot(n[k],n.kn,d.flex);
  const back=d.thigh-d.flex;for(const k of['he','to'])n[k]=rot(n[k],n.an,back);
  if(stance){const lo=g=>Math.max(g.near.he[1],g.near.to[1]),dy=lo(f)-lo(o);for(const s of['near','far'])for(const k of KEYS)o[s][k][1]+=dy;}
  return o;
}
function grade(v,tol=0){ // 0 bien, 1 mejorable, 2 corregir
  const lv=(x,g)=>x<=0?0:x<g?1:2;
  return{shank:lv(v.shank-REF.shank-tol,6),flexC:v.flexC<REF.flexC[0]?lv(REF.flexC[0]-v.flexC,6):0,
    flexM:v.flexM<REF.flexM[0]?1:v.flexM>REF.flexM[1]?lv(v.flexM-REF.flexM[1],8):0,
    trunk:v.trunk<REF.trunk[0]?lv(REF.trunk[0]-v.trunk,4):lv(v.trunk-REF.trunk[1],6),
    elbow:v.elbow>REF.elbow[1]?lv(v.elbow-REF.elbow[1],20):v.elbow<REF.elbow[0]?1:0,
    push:lv(v.push-REF.push,6),swing:lv(REF.swing-v.swing,20)&&1,osc:lv(v.osc-REF.osc,2.5),cad:lv(REF.cad-v.cad,10)};
}
// ---- dibujo de la silueta (trazado SVG) ----
const r1=x=>Math.round(x*10)/10;
function limb(a,b,ra,rb){const d=dist(a,b)||1e-6,t=Math.atan2(b[1]-a[1],b[0]-a[0]),q=Math.acos(Math.max(-1,Math.min(1,(ra-rb)/d)));
  const p=(c,r,g)=>r1(c[0]+r*Math.cos(g))+' '+r1(c[1]+r*Math.sin(g));
  return`M${p(a,ra,t+q)}A${r1(ra)} ${r1(ra)} 0 ${q<Math.PI/2?1:1} 1 ${p(a,ra,t-q)}L${p(b,rb,t-q)}A${r1(rb)} ${r1(rb)} 0 0 1 ${p(b,rb,t+q)}Z`;}
// Devuelve trazados en unidades donde la pierna (cadera-tobillo) mide `u`
function body(f,L,u,org){
  const k=u/L,X=p=>[(p[0]-org[0])*k,(p[1]-org[1])*k],w=x=>x*u;
  const side=(g)=>{const h=X(g.hip),kn=X(g.kn),an=X(g.an),he=X(g.he),to=X(g.to);
    return limb(h,kn,w(.108),w(.066))+limb(kn,mid(kn,an),w(.066),w(.07))+limb(mid(kn,an),an,w(.07),w(.038))+limb(an,he,w(.038),w(.04))+limb(he,to,w(.042),w(.028))+limb(an,to,w(.036),w(.024));};
  const arm=g=>{const s=X(g.sh),e=X(g.el),r=X(g.wr);return limb(s,e,w(.062),w(.044))+limb(e,r,w(.044),w(.03))+limb(r,[r[0]+(r[0]-e[0])*.12,r[1]+(r[1]-e[1])*.12],w(.038),w(.036));};
  const S=X(mid(f.near.sh,f.far.sh)),H=X(mid(f.near.hip,f.far.hip)),E=X(mid(f.near.ear,f.far.ear)),lm=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  const up=[(S[0]-H[0]),(S[1]-H[1])],n=Math.hypot(...up)||1,U=[up[0]/n,up[1]/n],top=[E[0]+U[0]*w(.05),E[1]+U[1]*w(.05)];
  const core=limb(lm(S,H,.06),lm(S,H,.5),w(.118),w(.128))+limb(lm(S,H,.5),H,w(.112),w(.118))+limb(S,E,w(.062),w(.056))+limb(top,[E[0]-U[0]*w(.045)+w(.02),E[1]-U[1]*w(.045)+w(.0)],w(.108),w(.082));
  return{far:side(f.far)+arm(f.far),near:core+side(f.near)+arm(f.near),pt:p=>X(p)};
}
// ---- nota por zonas (0-100): 100 dentro del rango, baja según lo lejos que esté ----
function score(v,fps){
  const tol=fps<45?3:0,q=(x,g)=>100-Math.max(0,Math.min(1,x/g))*70,z={
    'Aterrizaje':Math.min(q(v.shank-REF.shank-tol,16),q(REF.flexC[0]-v.flexC,14)),
    'Apoyo':Math.min(q(Math.max(v.flexM-REF.flexM[1],REF.flexM[0]-v.flexM),22),q(v.osc-REF.osc,6)),
    'Empuje':q(v.push-REF.push,16),'Recobro':q(REF.swing-v.swing,45),
    'Tronco':q(Math.max(v.trunk-REF.trunk[1],REF.trunk[0]-v.trunk),16),'Brazos':q(Math.max(v.elbow-REF.elbow[1],REF.elbow[0]-v.elbow),45),'Cadencia':q(REF.cad-v.cad,25)};
  const w={'Aterrizaje':3,'Apoyo':2,'Empuje':2,'Recobro':1,'Tronco':2,'Brazos':1,'Cadencia':2};let a=0,b=0;for(const k in z){z[k]=Math.round(z[k]);a+=z[k]*w[k];b+=w[k];}
  return{total:Math.round(a/b),zones:z};
}
// ---- repeticiones de un ejercicio de pierna ----
const REP={sq:{flex:95,trunk:50},sent:{flex:60,trunk:40},zanc:{flex:80,trunk:18}};
function reps(raw,asp,fps,kind){
  const pr=prepare(raw,asp,fps);if(!pr)return{error:'cuerpo'};
  const P=pr.P,h=P.map(f=>Math.max(f.near.he[1],f.near.to[1],f.far.he[1],f.far.to[1])-(f.near.hip[1]+f.far.hip[1])/2),top=h.slice().sort((a,b)=>a-b)[Math.floor(h.length*.9)],out=[];
  const turn=f=>({near:f.far,far:f.near}),leg=f=>kind==='zanc'?(f.near.an[0]>f.far.an[0]?f:turn(f)):kind==='sent'?(Math.max(f.near.he[1],f.near.to[1])>=Math.max(f.far.he[1],f.far.to[1])?f:turn(f)):f;
  let a=-1,lo=0;for(let i=0;i<h.length;i++){const x=h[i]/top;if(a<0){if(x<.92){a=i;lo=i;}}else{if(h[i]<h[lo])lo=i;if(x>.95){if(i-a>fps*.35){const g=angles(leg(P[lo]));out.push({i:lo,flex:g.flex,trunk:g.trunk});}a=-1;}}}
  if(!out.length)return{error:'reps'};
  const T=REP[kind];for(const o of out)o.ok=o.flex>=T.flex-5&&Math.abs(o.trunk)<=T.trunk;
  const worst=out.slice().sort((x,y)=>x.flex-y.flex)[0];return{reps:out,target:T,L:pr.L,worst,frame:P[worst.i]};
}
return{analyse,body,angles,mid,REF,score,reps,grade};
})();
if(typeof module!=='undefined')module.exports=Gait;
