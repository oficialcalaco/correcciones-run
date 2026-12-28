// Esqueleto, contorno, posturas por ángulos y biblioteca de ejercicios. Usa Gait.
const Fig=(()=>{
const D=Math.PI/180,mid=Gait.mid,r=x=>Math.round(x*10)/10,P=p=>r(p[0])+' '+r(p[1]),lm=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
// Esqueleto en SVG. f: puntos {near,far}; L: largo de pierna; u: tamaño en pantalla
function skel(f,L,u,org){
  const k=u/L,X=p=>[(p[0]-org[0])*k,(p[1]-org[1])*k],w=x=>r(x*u);
  const bone=(a,b)=>`M${P(a)}L${P(b)}`,dot=(p,q)=>`<circle cx="${r(p[0])}" cy="${r(p[1])}" r="${w(q)}"/>`;
  const twin=(a,b,s)=>{const n=Math.hypot(b[0]-a[0],b[1]-a[1])||1,v=[-(b[1]-a[1])/n*u*s,(b[0]-a[0])/n*u*s],q=lm(a,b,.5);return`M${P(a)}Q${r(q[0]+v[0]*2)} ${r(q[1]+v[1]*2)} ${P(b)}`;};
  const side=g=>{const h=X(g.hip),n=X(g.kn),a=X(g.an),e=X(g.he),t=X(g.to),s=X(g.sh),l=X(g.el),c=X(g.wr),hand=[c[0]+(c[0]-l[0])*.22,c[1]+(c[1]-l[1])*.22];
    return`<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${w(.034)}" d="${bone(h,n)}${bone(n,a)}${bone(s,l)}${bone(l,c)}"/><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${w(.018)}" d="${twin(n,a,.028)}${twin(l,c,-.02)}M${P(a)}L${P(e)}L${P(t)}L${P(a)}${bone(c,hand)}"/>`
      +`<g fill="currentColor">${dot(h,.042)}${dot(n,.042)}${dot(a,.03)}${dot(s,.036)}${dot(l,.028)}${dot(c,.022)}</g>`;};
  const S=X(mid(f.near.sh,f.far.sh)),H=X(mid(f.near.hip,f.far.hip)),E=X(mid(f.near.ear,f.far.ear)),n=Math.hypot(S[0]-H[0],S[1]-H[1])||1,U=[(S[0]-H[0])/n,(S[1]-H[1])/n],V=[-U[1],U[0]];
  const at=(h,v)=>[H[0]+U[0]*n*h+V[0]*u*v,H[1]+U[1]*n*h+V[1]*u*v];
  let ribs='';for(let i=0;i<5;i++){const h=.93-i*.105,q=.085+Math.sin((i+1)/5*2.3)*.035;ribs+=`M${P(at(h,-.055))}Q${P(at(h+.02,q+.05))} ${P(at(h-.09,q))}`;}
  const a=Math.atan2(V[1],V[0])/D,sk=[E[0]+U[0]*u*.05+V[0]*u*.012,E[1]+U[1]*u*.05+V[1]*u*.012];
  const core=`<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="${w(.03)}" d="M${P(at(0,-.03))}C${P(at(.35,.03))} ${P(at(.7,-.1))} ${P(at(1,-.03))}L${P(lm(at(1,-.03),E,.9))}"/>`
    +`<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="${w(.016)}" d="${ribs}M${P(at(.9,.1))}L${P(at(.52,.12))}"/>`
    +`<path fill="currentColor" d="M${P(at(.15,-.075))}Q${P(at(.2,.03))} ${P(at(.11,.085))}Q${P(at(.02,.09))} ${P(at(-.07,.025))}Q${P(at(-.02,-.08))} ${P(at(.15,-.075))}Z"/>`
    +`<g transform="translate(${P(sk)}) rotate(${r(a)}) scale(${r(u)/100})"><path fill="currentColor" fill-rule="evenodd" d="M-10 1C-11-8-4-13 2-13C9-13 12-7 11.500-1L12 3L9 4.500L8.500 10L1 9L0 4.500C-5 6-9 5-10 1ZM5.500-3a2.700 2.700 0 1 0 5.400 0a2.700 2.700 0 1 0-5.400 0Z"/></g>`;
  return`<g opacity=".42">${side(f.far)}</g>${core}${side(f.near)}`;
}
// Contorno en líneas. Con `id` queda hueco (para poner encima de una foto)
function outline(b,id){
  if(id)return`<mask id="${id}" maskUnits="userSpaceOnUse" x="-150" y="-150" width="300" height="300"><path fill="#fff" d="M-150-150H150V150H-150Z"/><path fill="#000" d="${b.far}${b.near}"/></mask><path mask="url(#${id})" class="rl" stroke-width="5" d="${b.far}${b.near}"/>`;
  return`<g class="rf"><path class="rl" stroke-width="3" d="${b.far}"/><path d="${b.far}"/></g><path class="rl" stroke-width="5" d="${b.near}"/><path class="rb" d="${b.near}"/>`;
}
// Postura: t tronco, n/f [muslo, rodilla, pie], an/af [brazo, codo], up altura sobre el suelo
function pose(q){
  const go=(p,a,l)=>[p[0]+Math.sin(a*D)*l,p[1]+Math.cos(a*D)*l],H=[0,0],S=go(H,180-q.t,.6),E=go(S,180-q.t-(q.hd??4),.2);
  const leg=([a,b,c=0])=>{const kn=go(H,a,.5),an=go(kn,a-b,.5),he=go(an,a-b-22,.075);return{hip:H,kn,an,he,to:go(he,90+c,.25)};};
  const arm=([a,b])=>{const el=go(S,a,.33);return{ear:E,sh:S,el,wr:go(el,a+b,.3)};};
  const o={near:{...leg(q.n),...arm(q.an)},far:{...leg(q.f),...arm(q.af)}};let lo=-9;
  for(const s of['near','far'])for(const k in o[s])lo=Math.max(lo,o[s][k][1]);
  const dy=-(q.up||0)-lo;for(const s of['near','far'])for(const k in o[s])o[s][k]=[o[s][k][0]+(q.x||0),o[s][k][1]+dy];return o;
}
const swap=q=>({...q,n:q.f,f:q.n,an:q.af,af:q.an}),mix=(a,b,w)=>{const o={};for(const k of['t','up','x','hd'])o[k]=(a[k]??(k==='hd'?4:0))*(1-w)+(b[k]??(k==='hd'?4:0))*w;for(const k of['n','f','an','af'])o[k]=[0,1,2].map(i=>(a[k][i]||0)*(1-w)+(b[k][i]||0)*w);return o;};
const A1=[-35,85],A2=[25,90],ST={t:3,n:[2,4],f:[-2,4],an:[0,12],af:[0,12]};
const RN=[[25,20,8],[14,40,0],[-22,14,-38],[14,95,-45],[42,88,-10],[38,40,5]],run=t=>RN.map((n,i)=>({t,n,f:RN[(i+3)%6],an:i<2||i>4?A1:A2,af:i<2||i>4?A2:A1,up:i===2||i===5?.06:0}));
const alt=q=>[q,swap(q)];
// n nombre, k posturas en bucle, s segundos por vuelta
const EX={
 metro:{n:'Rodaje con metrónomo',s:.7,k:run(8)},prog:{n:'Progresivos',s:.62,k:run(10)},
 skip:{n:'Skipping bajo',s:.75,k:alt({t:5,n:[52,85,-5],f:[0,6,-12],an:A1,af:A2})},
 sent:{n:'Sentadilla a una pierna',s:3,k:[{...ST,f:[25,20]},{t:32,n:[62,88],f:[60,6,40],an:[78,5],af:[78,5]}]},
 sq:{n:'Sentadilla',s:3,k:[{...ST,n:[3,6],f:[3,6]},{t:36,n:[84,112],f:[84,112],an:[80,5],af:[80,5]}]},
 tob:{n:'Saltos de tobillo',s:.7,k:[{t:2,n:[4,9],f:[4,9],an:[-8,70],af:[-8,70]},{t:2,n:[1,2,-55],f:[1,2,-55],an:[12,70],af:[12,70],up:.16}]},
 step:{n:'Subida al cajón',s:2.6,box:1,k:[{t:14,n:[72,88],f:[-8,6,-15],an:A1,af:A2,x:-.18,up:0},{t:3,n:[2,4],f:[55,85],an:A2,af:A1,x:.24,up:.3}]},
 zanc:{n:'Zancadas',s:3,k:[ST,{t:4,n:[68,76],f:[-28,58,-62],an:A1,af:A2}]},
 caida:{n:'Caída y salida',s:2.6,k:[ST,{t:16,n:[-15,1],f:[-15,1],an:[0,15],af:[0,15],x:.1},{t:18,n:[52,78],f:[-24,8,-35],an:A1,af:A2,x:.25}]},
 plancha:{n:'Plancha',s:3,k:[{t:81,n:[-81,0,-72],f:[-81,0,-72],an:[2,88],af:[2,88],x:.12,hd:-6},{t:79,n:[-80,0,-72],f:[-80,0,-72],an:[2,88],af:[2,88],x:.12,hd:-6}]},
 pared:{n:'Inclinación en la pared',s:1.8,wall:1,k:alt({t:28,n:[62,85],f:[-26,3,-32],an:[62,18],af:[62,18],x:-.05})},
 psoas:{n:'Estiramiento de psoas',s:3.5,k:[{t:0,n:[82,82],f:[-4,88,-80],an:[10,60],af:[10,60]},{t:-3,n:[88,104],f:[-26,68,-80],an:[10,60],af:[10,60],x:.1}]},
 puente:{n:'Puente a una pierna',s:2.8,k:[{t:-94,n:[138,138],f:[138,40],an:[88,2],af:[88,2],hd:0,x:-.1},{t:-117,n:[117,117],f:[117,2],an:[86,2],af:[86,2],hd:26,x:-.1}]},
 tal:{n:'Talones al glúteo',s:.7,k:alt({t:6,n:[4,122,-60],f:[-2,8,-10],an:A1,af:A2})},
 cuesta:{n:'Cuestas cortas',s:.62,hill:1,k:run(14)},
 brazo:{n:'Braceo en el sitio',s:1,k:alt({t:4,n:[3,8],f:[-3,8],an:[-42,88],af:[28,92]})},
 comba:{n:'Comba',s:.55,k:[{t:2,n:[6,14],f:[6,14],an:[8,75],af:[8,75]},{t:2,n:[4,10,-45],f:[4,10,-45],an:[8,78],af:[8,78],up:.09}]}};
// fotograma de un ejercicio en el instante s
function exFrame(e,s){const n=e.k.length,x=(s/e.s%1+1)%1*n,i=Math.floor(x),w=x-i,q=n===2&&e.s>1.5||n===3?(1-Math.cos(Math.PI*w))/2:w;return pose(mix(e.k[i],e.k[(i+1)%n],q));}
const base={t:8,f:[-12,80,-30],an:A1,af:A2},P2=(b,g)=>[{...base,...b},{...base,...g}];
// [así no, así sí, texto no, texto sí]
const PAIR={
 shank:[...P2({n:[32,5,18],f:[-28,70,-40]},{n:[23,21,4]}),'Pie lejos, tibia inclinada','Pie bajo ti, tibia recta'],
 flexC:[...P2({n:[17,1,14]},{n:[23,21,4]}),'Rodilla bloqueada','Rodilla suelta'],
 sink:[...P2({n:[44,80],f:[10,95,-40],t:14},{n:[20,40],f:[8,100,-40]}),'Cadera hundida','Cadera alta'],
 stiff:[...P2({n:[3,6],f:[8,100,-40]},{n:[20,40],f:[8,100,-40]}),'Pierna rígida','La rodilla cede'],
 up:[...P2({t:-5,n:[20,40]},{t:9,n:[20,40]}),'Tronco atrás','Todo el cuerpo inclinado'],
 over:[...P2({t:32,n:[20,40]},{t:9,n:[20,40]}),'Doblado por la cintura','Pecho alto'],
 push:[...P2({n:[-3,26,-20],f:[30,75]},{n:[-24,10,-38],f:[45,85]}),'Sales antes de tiempo','Empuje completo'],
 swing:[...P2({n:[14,45,-20],f:[0,18]},{n:[24,105,-40],f:[0,18]}),'Talón bajo','Talón hacia el glúteo'],
 osc:[...P2({n:[-10,25,-40],f:[48,70],up:.24},{n:[-20,14,-38],f:[42,80],up:.07}),'Hacia arriba','Hacia delante'],
 cad:[...P2({n:[36,8,16],f:[-34,60,-45]},{n:[22,22,3],f:[-8,85,-35]}),'Pasos largos','Pasos cortos y rápidos'],
 open:[...P2({n:[20,40],an:[-28,18],af:[32,20]},{n:[20,40]}),'Brazos estirados','Codo a unos 90°'],
 shut:[...P2({n:[20,40],an:[-12,142],af:[12,142]},{n:[20,40]}),'Manos al cuello','Codo a unos 90°']};
return{skel,outline,pose,EX,exFrame,PAIR};
})();
