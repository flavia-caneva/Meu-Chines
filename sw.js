/* Meu Chinês 4.24 — offline de verdade, e leve.
   Guarda o app inteiro no aparelho na primeira visita com internet.
   Depois disso, aulas, dicionário, dicas, treininho, mapa das pecinhas
   e progresso abrem sem internet. Busca online, vídeos e nuvem esperam
   a internet voltar.
   Leveza (2.9): só mexemos nos arquivos do próprio app. Pedidos pra
   outros sites (vídeos, nuvem, busca online) passam direto, sem baixar
   nem guardar cópia a cada vez — era peso à toa no aparelho. */
const CACHE='meu-chines-v58';
const ARQUIVOS=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','som-do-e.mp3','tracos-hsk123.json','ARPHICPL.TXT'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>Promise.all(
    /* um arquivo que falhar (ex.: mp3 que não subiu) não derruba o offline inteiro */
    ARQUIVOS.map(a=>c.add(a).catch(()=>{}))
  )).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys()
    .then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  /* outros sites: direto, sem interceptar (leveza) */
  if(url.origin!==self.location.origin)return;
  /* abrir o app: rede primeiro (pega versão nova), sem rede usa o guardado */
  if(e.request.mode==='navigate'){
    e.respondWith(fetch(e.request).then(r=>{
      const c=r.clone();caches.open(CACHE).then(cache=>cache.put('index.html',c));return r;
    }).catch(()=>caches.match('index.html').then(r=>r||caches.match('./'))));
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
