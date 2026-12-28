// Versión instalable desde el navegador: www + manifiesto + funcionamiento sin conexión -> sitio/
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import{execSync}from'node:child_process';
execSync('node web/build.mjs',{stdio:'inherit'});const O='sitio';fs.rmSync(O,{recursive:true,force:true});fs.cpSync('www',O,{recursive:true});
fs.cpSync('web/iconos',O+'/iconos',{recursive:true});
fs.writeFileSync(O+'/manifest.webmanifest',JSON.stringify({name:'Correcciones Run',short_name:'Correcciones',lang:'es',start_url:'./',scope:'./',display:'standalone',orientation:'portrait',background_color:'#b23f2b',theme_color:'#b23f2b',icons:[{src:'iconos/192.png',sizes:'192x192',type:'image/png'},{src:'iconos/512.png',sizes:'512x512',type:'image/png'},{src:'iconos/512-m.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]}));
let h=fs.readFileSync(O+'/index.html','utf8');const r=(a,b)=>{if(!h.includes(a))throw Error(a);h=h.replace(a,b);};
r('</head>','<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="iconos/180.png"><link rel="icon" href="iconos/192.png"><meta name="theme-color" content="#b23f2b"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Correcciones"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"></head>');
r('max="220" value="182"','max="220" value="175"');
r('</body>',`<style>#inst{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:9;background:var(--ink);color:var(--bg);border-radius:12px;padding:14px 16px;display:flex;gap:12px;align-items:center}#inst p{flex:1;font-size:15px}#inst button{border-color:var(--bg);padding:0 14px}</style>
<div id="inst" hidden><p id="insp"></p><button id="insb">Vale</button></div>
<script>{const st=matchMedia('(display-mode: standalone)').matches||navigator.standalone,i=document.getElementById('inst'),p=document.getElementById('insp'),b=document.getElementById('insb');let ev=null,seen=0;try{seen=localStorage.getItem('inst-ok')}catch{}
const hide=()=>{i.hidden=true;try{localStorage.setItem('inst-ok','1')}catch{}};b.onclick=()=>{if(ev){ev.prompt();ev=null;}hide();};
if(!st&&!seen&&/iPhone|iPad/.test(navigator.userAgent)){p.textContent='Para instalarla: pulsa Compartir en Safari y luego «Añadir a pantalla de inicio».';i.hidden=false;}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ev=e;if(!st&&!seen){p.textContent='Instálala para usarla como una app, también sin conexión.';b.textContent='Instalar';i.hidden=false;}});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');navigator.storage?.persist?.();}</script></body>`);
fs.writeFileSync(O+'/index.html',h);
const list=[];const walk=d=>{for(const f of fs.readdirSync(d)){const p=path.join(d,f);fs.statSync(p).isDirectory()?walk(p):list.push(path.relative(O,p).replaceAll('\\','/'));}};walk(O);
const v=crypto.createHash('sha1');for(const f of list.sort())v.update(fs.readFileSync(O+'/'+f));
fs.writeFileSync(O+'/sw.js',`const V='run-${v.digest('hex').slice(0,10)}',F=${JSON.stringify(['./',...list])};
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));});
`);fs.writeFileSync(O+'/.nojekyll','');
fs.writeFileSync(O+'/licencias.txt','Detección de postura: MediaPipe Pose, de Google (Apache License 2.0, https://www.apache.org/licenses/LICENSE-2.0).\nTipografía: Barlow, de Jeremy Tribby (SIL Open Font License 1.1).\n');
console.log('sitio listo',list.length,'archivos');
