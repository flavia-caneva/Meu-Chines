/* Meu Chinês 4.50 — offline de verdade, e leve.
   Guarda o app inteiro no aparelho na primeira visita com internet.
   Depois disso, aulas, dicionário, dicas, treininho, mapa das pecinhas
   e progresso abrem sem internet. Busca online, vídeos e nuvem esperam
   a internet voltar.
   Leveza (2.9): só mexemos nos arquivos do próprio app. Pedidos pra
   outros sites (vídeos, nuvem, busca online) passam direto, sem baixar
   nem guardar cópia a cada vez — era peso à toa no aparelho. */
const CACHE='meu-chines-v77';
const HANZI_CACHE='meu-chines-hanzi-v1';
const ARQUIVOS=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','som-do-e.mp3','historinhas-hsk456.json','tracos-hsk123456-0.json','tracos-hsk123456-1.json','tracos-hsk123456-2.json','tracos-hsk123456-3.json','tracos-hsk123456-4.json','ARPHICPL.TXT','familias-foneticas.js','portugues-mandarim.js','notifications.js'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>Promise.all(
    /* um arquivo que falhar (ex.: mp3 que não subiu) não derruba o offline inteiro */
    ARQUIVOS.map(a=>c.add(a).catch(()=>{}))
  )).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys()
    .then(ks=>Promise.all(ks.filter(k=>k.startsWith('meu-chines-')&&k!==CACHE&&k!==HANZI_CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  /* outros sites: direto, sem interceptar (leveza) */
  if(url.origin!==self.location.origin)return;
  /* Biblioteca complementar: nunca pré-carregada. Cache próprio, sem tocar nas aulas. */
  if(/\/hanzi-(?:biblioteca\.js|index\.json|dados-\d{2}\.json|fontes\.txt)$/.test(url.pathname)){
    e.respondWith(caches.open(HANZI_CACHE).then(async cache=>{
      const hit=await cache.match(e.request);if(hit)return hit;
      const r=await fetch(e.request);if(r.ok)try{await cache.put(e.request,r.clone())}catch(_){}
      return r;
    }));return;
  }
  /* abrir o app: rede primeiro (pega versão nova), mas com timeout
     curto (4.25): rede lenta não segura a abertura — em 2,5 s cai pro
     guardado e a rede continua atualizando o cache em segundo plano.
     Sem guardado ainda (primeira visita), espera a rede mesmo. */
  if(e.request.mode==='navigate'){
    const rede=fetch(e.request).then(r=>{
      const c=r.clone();caches.open(CACHE).then(cache=>cache.put('index.html',c));return r;
    });
    e.respondWith(new Promise(resolve=>{
      let pronto=false;
      const fim=r=>{if(!pronto&&r){pronto=true;resolve(r)}};
      rede.then(fim).catch(()=>{
        caches.match('index.html').then(r=>fim(r||caches.match('./')));
      });
      setTimeout(()=>{
        if(pronto)return;
        caches.match('index.html').then(r=>{
          if(r)fim(r);
          else rede.then(fim).catch(()=>caches.match('./').then(fim));
        });
      },2500);
    }));
    return;
  }
  /* arquivos do próprio app: guardado primeiro, sem baixar de novo
     a cada abertura (a versão nova chega pela navegação + cache novo) */
  e.respondWith(caches.match(e.request).then(guardado=>{
    if(guardado)return guardado;
    return fetch(e.request).then(r=>{
      if(r&&r.ok){
        const c=r.clone();caches.open(CACHE).then(cache=>cache.put(e.request,c));
      }
      return r;
    });
  }));
});

// Use the existing PWA worker; Firebase data-only messages avoid double display.
self.addEventListener('notificationclick',e=>{
  if(e.notification.data?.mc!==1)return;
  e.stopImmediatePropagation();e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    const base=new URL('./',self.location.href).href;
    const existing=cs.find(c=>c.url.startsWith(base));
    return existing?existing.focus():self.clients.openWindow(base);
  }));
});
try{
  importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js','https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
  firebase.initializeApp({apiKey:"AIzaSyC1LC72HxyFa3RTHy1D8IzL_hfCCd7a6us",authDomain:"meu-projeto-de-saude.firebaseapp.com",projectId:"meu-projeto-de-saude",messagingSenderId:"638848839267",appId:"1:638848839267:web:3eb054f47b772bffa55256"});
  firebase.messaging().onBackgroundMessage(p=>{
    if(p.data?.mc!=='1')return;
    return self.registration.showNotification('Meu Chinês',{body:String(p.data.body||'').slice(0,400),tag:p.data.tag,icon:'icon-192.png',data:{mc:1}});
  });
}catch(_){/* Offline support must remain functional if the messaging SDK is unavailable. */}
