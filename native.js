// Une la app web con el móvil: guardar y compartir la ficha, copiar texto y no perder el historial.
(()=>{
const A=window.Native,C=window.Capacitor?.Plugins; // Android propio | iOS con Capacitor
const b64=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(b);});
const save=async({filename,data})=>{const d=await b64(data);
  if(A)return A.share(d,filename);
  const f=await C.Filesystem.writeFile({path:filename,data:d,directory:'CACHE'});await C.Share.share({files:[f.uri]}).catch(e=>{if(!/cancel/i.test(e?.message))throw e;});};
// en el navegador: hoja de compartir del móvil o descarga normal
const webSave=async({filename,data})=>{const f=new File([data],filename,{type:data.type});if(navigator.canShare?.({files:[f]})){try{return await navigator.share({files:[f]});}catch(e){if(e.name==='AbortError')return;}}const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000);};
window.claude={use:async n=>n==='downloads'?{save:A||C?.Share?save:webSave}:null};
if(A)try{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>A.copy(t)}});}catch{}
// iOS puede vaciar el almacén de la página si falta espacio: copia de seguridad en las preferencias de la app
const P=C?.Preferences,K=['carrera-v1-hist','carrera-v1-alt'];
if(P){const back=()=>K.forEach(k=>{const v=localStorage.getItem(k);if(v)P.set({key:k,value:v});});
  (async()=>{let n=0;for(const k of K)if(!localStorage.getItem(k)){const{value}=await P.get({key:k});if(value){localStorage.setItem(k,value);n++;}}if(n)location.reload();})();
  document.addEventListener('visibilitychange',()=>document.hidden&&back());setInterval(back,30000);}
})();
