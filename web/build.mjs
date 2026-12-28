// Prepara www/ (lo que lleva la app dentro) a partir de web/src: fuentes incluidas y sin nada que pida internet.
import fs from 'node:fs';import path from 'node:path';
const S='web/src',O='www';fs.rmSync(O,{recursive:true,force:true});fs.cpSync(S,O,{recursive:true});fs.mkdirSync(O+'/fonts');
let css='';for(const[p,f,ws]of[['barlow','Barlow',[400,500,600]],['barlow-condensed','Barlow Condensed',[600,700]]])for(const w of ws){const n=`${p}-latin-${w}-normal.woff2`;fs.copyFileSync(`node_modules/@fontsource/${p}/files/${n}`,`${O}/fonts/${n}`);css+=`@font-face{font-family:"${f}";font-weight:${w};src:url(fonts/${n}) format("woff2")}`;}
let h=fs.readFileSync(S+'/index.html','utf8');
const r=(a,b)=>{if(!h.includes(a))throw Error('No encuentro: '+a);h=h.replace(a,b);};
h=h.replace(/<link href="https:\/\/fonts\.googleapis[^>]*>/,`<style>${css}</style>`);
r('width=device-width,initial-scale=1','width=device-width,initial-scale=1,viewport-fit=cover');
r('</head>','<style>header{padding-top:calc(22px + env(safe-area-inset-top))!important}#how{padding-bottom:calc(36px + env(safe-area-inset-bottom))!important}#nav{padding-top:env(safe-area-inset-top)}main section,#prep,#exres{scroll-margin-top:calc(48px + env(safe-area-inset-top))}dialog[open]{padding-top:calc(18px + env(safe-area-inset-top))!important}body{-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}input,textarea{-webkit-user-select:text;user-select:text}</style><script src="native.js"></script></head>');
r('<button id="demo" hidden>','<label class="btn">Grabar ahora<input class="file" id="cam" type="file" accept="video/*" capture="environment"></label><button id="demo" hidden>');
r('; si preguntas al entrenador, se le envían esas medidas','');
if(/https:\/\/(?!www\.w3)/.test(h))throw Error('Queda un enlace externo');
fs.writeFileSync(O+'/index.html',h);fs.copyFileSync('web/native.js',O+'/native.js');
console.log('www listo');
