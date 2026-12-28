// Test-only service worker; its scope is /Meu-Chines/qa-notificacoes/.
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>e.waitUntil((async()=>{
 let d;try{d=e.data.json()}catch{return}
 if(d.mc!==1||d.tag!=='mc-test')return;
 await self.registration.showNotification('Meu Chinês — teste',{body:'Notificação de teste recebida com sucesso.',tag:'mc-qa-test',icon:'../icon-192.png'});
 const clients=await self.clients.matchAll({type:'window',includeUncontrolled:false});
 for(const c of clients)c.postMessage({type:'MC_QA_RECEIVED'});
})()));
