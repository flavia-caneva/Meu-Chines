(function(){
'use strict';
const b64=b=>btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const decode=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));
const secretKey=()=>window.mcScopedKey('mcPushToken');
let chain=Promise.resolve();
async function api(path,secret,data={}){
 const base=window.MC_FREE_PUSH_URL;
 if(!base||!/^https:\/\/[a-z0-9.-]+\.workers\.dev$/i.test(base))throw Error('Servidor gratuito ainda não configurado.');
 const r=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...(secret?{Authorization:'Bearer '+secret}:{})},body:JSON.stringify(data),cache:'no-store',credentials:'omit',redirect:'error'});
 const result=await r.json();if(!r.ok)throw Error(r.status===403?'Código de ativação necessário ou inválido.':r.status===429?'Aguarde e tente novamente.':'Não foi possível confirmar as notificações.');
 return result;
}
window.mcPushFree=function(action,prefs,current){
 // Capture the private activation code before any network request or re-render.
 const {activationInvite:invite,...schedule}=prefs||{};
 const run=async()=>{
  if(!current())throw Error('Entre na sua conta.');
  const k=secretKey();let secret=localStorage.getItem(k);const reg=await navigator.serviceWorker.ready;
  if(action==='disable'){
   // Disable local push first, so the old account cannot receive private notices after logout.
   const sub=await reg.pushManager.getSubscription();if(sub)await sub.unsubscribe();
   if(secret){await api('/disable',secret);localStorage.removeItem(k)}
   return;
  }
  if(action==='test'){if(!secret)throw Error('Ative primeiro.');await api('/test',secret);return}
  if(!('PushManager' in window)||Notification.permission!=='granted')throw Error('Permita as notificações.');
  if(!window.mcNotificationProjection)throw Error('Atualize o aplicativo.');
  const c=window.mcNotificationProjection.local(new Date(),schedule.zone);
  const projection={day:c.day,content:window.mcNotificationProjection.build(window.S,c.day,c.dow)};
  // Only today's notification text and schedule are transferred, never Firebase credentials or raw records.
  const conf=await api('/config',null);
  if(!current())throw Error('A conta mudou.');
  const existing=await reg.pushManager.getSubscription();
  const sub=existing||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decode(conf.publicKey)});
  if(!current())throw Error('A conta mudou.');
  if(!secret){secret=b64(crypto.getRandomValues(new Uint8Array(32)));localStorage.setItem(k,secret)}
  try{await api('/register',secret,{prefs:schedule,subscription:sub.toJSON(),projection,invite})}
  catch(e){throw e}
  if(!current())throw Error('A conta mudou.');
  const field=document.getElementById('mcPushInvite');if(field)field.value='';
 };
 const job=chain.then(run);chain=job.catch(()=>{});return job;
};
})();
