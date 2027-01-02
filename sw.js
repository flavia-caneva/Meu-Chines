/* Meu Chinês 4.70 — offline de verdade, e leve.
   Guarda o app inteiro no aparelho na primeira visita com internet.
   Depois disso, aulas, dicionário, dicas, treininho, mapa das pecinhas
   e progresso abrem sem internet. Busca online, vídeos e nuvem esperam
   a internet voltar.
   Leveza (2.9): só mexemos nos arquivos do próprio app. Pedidos pra
   outros sites (vídeos, nuvem, busca online) passam direto, sem baixar
   nem guardar cópia a cada vez — era peso à toa no aparelho. */
const CACHE='meu-chines-v109';
const HANZI_CACHE='meu-chines-hanzi-v3';
const ARQUIVOS=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','som-do-e.mp3','ARPHICPL.TXT','familias-foneticas.js','hanzi-logica.js?v=462','gramatica-visual.js?v=469','portugues-mandarim.js','notifications.js','notifications-free-config.js','notifications-projection.js','notifications-free-client.js','hanzi-biblioteca.js?v=467','orientador-estudos.js?v=470','vocabulario-essencial.js?v=470'];
// Large, unchanged teaching packages are prepared after the core is usable.
const OPTIONAL_CACHE='meu-chines-medium-v1';
const OPTIONAL=['historinhas-hsk456.json', 'tracos-hsk123456-0.json', 'tracos-hsk123456-1.json', 'tracos-hsk123456-2.json', 'tracos-hsk123456-3.json', 'tracos-hsk123456-4.json'];
let preparing=null;
async function prepareOptional(){
 const cache=await caches.open(OPTIONAL_CACHE);
 // Reuse packages already downloaded by the previous version before deleting that cache.
 for(const path of OPTIONAL){
   const u=new URL(path,self.location.href);
   if(await cache.match(u))continue;
   const saved=await caches.match(u);if(saved){await cache.put(u,saved);continue;}
   try{const r=await fetch(u);if(r.ok)await cache.put(u,r)}catch(_){}
 }
}
self.addEventListener('message',e=>{
 if(e.data?.type!=='MC_OFFLINE_PREPARE')return;
 if(!preparing)preparing=prepareOptional().finally(()=>{preparing=null});
 e.waitUntil(preparing);
});
// A partial update must not replace a working offline core.
const REQUIRED=new Set(['./','index.html','orientador-estudos.js?v=470','vocabulario-essencial.js?v=470','hanzi-biblioteca.js?v=467','familias-foneticas.js','hanzi-logica.js?v=462','gramatica-visual.js?v=469','portugues-mandarim.js']);
self.addEventListener('install',e=>{
 e.waitUntil(caches.open(CACHE).then(c=>Promise.all(ARQUIVOS.map(async a=>{
   const request=new Request(new URL(a,self.location.href),{cache:'reload'});
   try{await c.add(request)}catch(err){if(REQUIRED.has(a))throw err}
 }))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
   const ks=await caches.keys(),optional=await caches.open(OPTIONAL_CACHE),hanzi=await caches.open(HANZI_CACHE);
   // Migrate downloaded details and strokes already on the device; never copy a stale index.
   for(const k of ks.filter(k=>k.startsWith('meu-chines-')&&![CACHE,HANZI_CACHE,OPTIONAL_CACHE].includes(k))){
     const old=await caches.open(k);
     try{for(const path of OPTIONAL){const u=new URL(path,self.location.href),saved=await old.match(u);if(saved&&!(await optional.match(u)))await optional.put(u,saved)}
     if(/^meu-chines-hanzi-v[12]$/.test(k))for(const request of await old.keys()){if(/\/hanzi-dados-\d{2}\.json$/.test(new URL(request.url).pathname)){const saved=await old.match(request);if(saved)await hanzi.put(request,saved)}}
     await caches.delete(k)}catch(_){/* Keep the previous cache intact if migration fails. */}
   }await self.clients.claim();
 })());
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  /* outros sites: direto, sem interceptar (leveza) */
  if(url.origin!==self.location.origin)return;
  /* A página de QA tem inscrição própria e nunca entra no cache do app. */
  if(/\/qa-notificacoes(?:\/|$)/.test(url.pathname))return;
  /* A busca usa o índice embutido. O código das fichas é pré-carregado; detalhes continuam opcionais. */
  if(/\/hanzi-(?:biblioteca\.js|index\.json|dados-\d{2}\.json|fontes\.txt)$/.test(url.pathname)){
    e.respondWith(caches.open(CACHE).then(async current=>{const local=await current.match(e.request);if(local)return local;return caches.open(HANZI_CACHE).then(async cache=>{
      const hit=await cache.match(e.request);if(hit)return hit;
      const r=await fetch(e.request);if(r.ok)try{await cache.put(e.request,r.clone())}catch(_){}
      return r;
    });}));return;
  }
  /* abrir o app: rede primeiro (pega versão nova), mas com timeout
     curto (4.25): rede lenta não segura a abertura — em 2,5 s cai pro
     guardado e a rede continua atualizando o cache em segundo plano.
     Sem guardado ainda (primeira visita), espera a rede mesmo. */
  if(e.request.mode==='navigate'){
    const root=new URL('./',self.location.href);
    if(url.pathname!==root.pathname&&url.pathname!==new URL('index.html',root).pathname)return;
    const rede=fetch(e.request).then(r=>{
      if(r.ok){const c=r.clone();caches.open(CACHE).then(cache=>cache.put('index.html',c));}return r;
    });
    e.respondWith(new Promise(resolve=>{
      let pronto=false;
      const fim=r=>{if(!pronto&&r){pronto=true;resolve(r)}};
      rede.then(fim).catch(()=>{
        caches.match('index.html').then(r=>r||caches.match('./')).then(r=>fim(r||Response.error()));
      });
      setTimeout(()=>{
        if(pronto)return;
        caches.match('index.html').then(r=>{
          if(r)fim(r);
          else rede.then(fim).catch(()=>caches.match('./').then(r=>fim(r||Response.error())));
        });
      },2500);
    }));
    return;
  }
  // Arquivos de ativação: sempre consultar a rede quando disponível, sem reutilizar HTTP cache antigo.
  if(/\/notifications(?:-free-config|-free-client|-projection)?\.js$/.test(url.pathname)){
    e.respondWith(caches.open(CACHE).then(async cache=>{
      const online=fetch(e.request,{cache:'reload'}).then(async r=>{
        if(!r.ok)throw Error('network');
        await cache.put(e.request,r.clone()).catch(()=>{});
        return r;
      });
      try{return await online}catch(_){return await cache.match(e.request)||Response.error()}
    }));return;
  }
  if(OPTIONAL.includes(url.pathname.split('/').pop())){
    e.respondWith(caches.open(OPTIONAL_CACHE).then(async c=>{const hit=await c.match(e.request);if(hit)return hit;const r=await fetch(e.request);if(r.ok)await c.put(e.request,r.clone()).catch(()=>{});return r}));return;
  }
  /* arquivos do próprio app: guardado primeiro, sem baixar de novo
     a cada abertura (a versão nova chega pela navegação + cache novo) */
  e.respondWith(caches.open(CACHE).then(cache=>cache.match(e.request)).then(guardado=>{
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
    const existing=cs.find(c=>{const u=new URL(c.url);return u.origin===self.location.origin&&(u.pathname===new URL(base).pathname||u.pathname===new URL('index.html',base).pathname)});
    return existing?existing.focus():self.clients.openWindow(base);
  }));
});
self.addEventListener('push',e=>{
  if(!e.data)return;
  let payload;try{payload=e.data.json()}catch{return}
  if(payload?.mc!==1||typeof payload.body!=='string'||typeof payload.tag!=='string')return;
  e.waitUntil(self.registration.showNotification('Meu Chinês',{body:payload.body.slice(0,400),tag:payload.tag.slice(0,100),icon:'icon-192.png',data:{mc:1}}));
});
