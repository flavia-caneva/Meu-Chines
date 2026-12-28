(function(){
'use strict';
const b64=b=>btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const decode=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));
const secretKey=()=>window.mcScopedKey('mcPushToken');
let chain=Promise.resolve();
async function api(path,secret,data={}){
 const base=window.MC_FREE_PUSH_URL;
 if(!base||!/^https:\/\/[a-z0-9.-]+\.workers\.dev$/i.test(base))throw Error('Servidor gratuito ainda não configurado.');
 let r;try{r=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...(secret?{Authorization:'Bearer '+secret}:{})},body:JSON.stringify(data),cache:'no-store',credentials:'omit',redirect:'error',...(typeof AbortSignal!=='undefined'&&AbortSignal.timeout?{signal:AbortSignal.timeout(20000)}:{})})}catch(_){throw Error('Sem resposta do servidor de notificações. Confira a internet e tente novamente. (N01)')}
 let result;try{result=await r.json()}catch(_){throw Error('Resposta inesperada do servidor. (N02)')}
 if(!r.ok){const error=Error(r.status===403?'Código de ativação necessário ou inválido. (N03)':r.status===429?'Aguarde um minuto e tente novamente. (N04)':r.status===400?'O servidor recusou a configuração de notificações. (N05)':r.status===409?(result.error==='endpoint_conflict'?'Inscrição anterior em conflito. (N10)':'Limite de dispositivos atingido. (N06)'):'Não foi possível confirmar as notificações. (N'+r.status+')');error.code=result.error;throw error}
 return result;
}
window.mcPushFree=function(action,prefs,current){
 // Capture the private activation code before any network request or re-render.
 const {activationInvite:invite,...schedule}=prefs||{};
 const run=async()=>{
  if(!current())throw Error('Entre na sua conta.');
  const k=secretKey();let secret=localStorage.getItem(k);const ready=navigator.serviceWorker.ready;
  let timer;const reg=await (typeof setTimeout==='function'?Promise.race([ready,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('A atualização do aplicativo não terminou. Feche e reabra o Meu Chinês. (N07)')),15000)})]).finally(()=>clearTimeout(timer)):ready);
  if(typeof location!=='undefined'&&reg.scope!==new URL('./',location.href).href)throw Error('Inscrição pertence a outra página. Abra o aplicativo principal. (N11)');
  if(action==='disable'){
   // Disable local push first, so the old account cannot receive private notices after logout.
   const sub=await reg.pushManager.getSubscription();if(sub)await sub.unsubscribe();
   if(secret){await api('/disable',secret);localStorage.removeItem(k)}
   return;
  }
  if(action==='test'){if(!secret)throw Error('Ative primeiro.');await api('/test',secret);return}
  if(!('PushManager' in window)||Notification.permission!=='granted')throw Error('Permita as notificações.');
  if(!window.mcNotificationProjection)throw Error('Atualize o aplicativo.');
  let projection;try{const c=window.mcNotificationProjection.local(new Date(),schedule.zone);
  projection={day:c.day,content:window.mcNotificationProjection.build(window.S,c.day,c.dow)}}catch(_){throw Error('Não foi possível preparar os lembretes do seu progresso. (N08)')}
  // Only today's notification text and schedule are transferred, never Firebase credentials or raw records.
  const conf=await api('/config',null);
  if(!current())throw Error('A conta mudou.');
  const existing=await reg.pushManager.getSubscription();
  let sub;try{sub=existing||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decode(conf.publicKey)})}catch(_){throw Error('O navegador não concluiu a inscrição push. (N09)')}
  if(!current())throw Error('A conta mudou.');
  if(!secret){secret=b64(crypto.getRandomValues(new Uint8Array(32)));localStorage.setItem(k,secret)}
  try{await api('/register',secret,{prefs:schedule,subscription:sub.toJSON(),projection,invite})}
  catch(e){
   // Retry only on explicit activation with an accepted private invitation, never automatically
   // during progress sync. Do not remove another device's registration on the server.
   if(e.code!=='endpoint_conflict'||!invite||!current())throw e;
   if(!await sub.unsubscribe())throw Error('Não foi possível renovar a inscrição anterior. (N10)');
   if(!current())throw Error('A conta mudou.');
   sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decode(conf.publicKey)});
   if(!current())throw Error('A conta mudou.');
   await api('/register',secret,{prefs:schedule,subscription:sub.toJSON(),projection,invite});
  }
  if(!current())throw Error('A conta mudou.');
  const field=document.getElementById('mcPushInvite');if(field)field.value='';
 };
 const job=chain.then(run);chain=job.catch(()=>{});return job;
};
})();
