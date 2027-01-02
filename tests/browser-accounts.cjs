// Integration test in Chromium with Firebase mocked (no real project credentials/data).
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');const html=fs.readFileSync(path.join(root,'index.html'));
const appModule='export function initializeApp(){return {}}';
const authModule=`
const state={currentUser:null}; let cb;
function getUser(){let uid=localStorage.getItem('mock-auth');return uid?{uid,email:uid+'@example.invalid'}:null}
export function getAuth(){state.currentUser=getUser();return state}
export function onAuthStateChanged(a,f){cb=f;setTimeout(()=>f(a.currentUser),30)}
export async function signInWithEmailAndPassword(a,email,p){let uid=email.split('@')[0];localStorage.setItem('mock-auth',uid);a.currentUser=getUser();cb(a.currentUser)}
export async function signOut(a){localStorage.removeItem('mock-auth');a.currentUser=null;cb(null)}
export async function sendPasswordResetEmail(){}
`;
const fireModule=`
export function getFirestore(){return {}}
export function doc(db,...p){return p.join('/')}
export function collection(db,...p){return p.join('/')}
export function onSnapshot(ref,cb){window.mockSnapshots=window.mockSnapshots||{};window.mockSnapshots[ref]=cb;return ()=>{delete window.mockSnapshots[ref]}}
export async function getDoc(ref){let s=localStorage.getItem('mock-cloud:'+ref);return {exists:()=>s!==null,data:()=>JSON.parse(s)}}
export async function setDoc(ref,v){localStorage.setItem('mock-cloud:'+ref,JSON.stringify(v))}
export async function deleteDoc(ref){localStorage.removeItem('mock-cloud:'+ref)}
export async function runTransaction(db,f){if(!navigator.onLine)throw Error("offline");let staged=[];const out=await f({get:getDoc,set:(ref,v)=>staged.push([ref,v])});for(const [r,v] of staged)await setDoc(r,v);return out}
`;
(async()=>{
 const server=http.createServer((req,res)=>{if(req.url==='/'||req.url==='/index.html'){res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(html)}else{let target=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!target.startsWith(root+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile()){res.writeHead(404);res.end();return}let ext=path.extname(target);res.writeHead(200,{'content-type':{'.js':'text/javascript','.json':'application/json','.png':'image/png','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json','.txt':'text/plain'}[ext]||'application/octet-stream'});fs.createReadStream(target).pipe(res)}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox']});
  const context=await browser.newContext({serviceWorkers:'block'});let errors=[];
  await context.route('**/*',async route=>{const u=route.request().url();if(u.startsWith(url))return route.continue();for(const [name,body] of [['firebase-app.js',appModule],['firebase-auth.js',authModule],['firebase-firestore.js',fireModule]])if(u.endsWith(name))return route.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body});return route.abort()});
  await context.addInitScript(()=>{
   if(localStorage.getItem('mock-seeded'))return;
   localStorage.setItem('mock-seeded','1');
   localStorage.setItem('meuChines',JSON.stringify({done:{legacyOnly:true},known:{历史:true}}));
   localStorage.setItem('meuChinesMapa',JSON.stringify({dia:'2026-12-26',hist:{历史:{etapa:2}}}));
   localStorage.setItem('mock-cloud:users/alice/chines/data',JSON.stringify({state:JSON.stringify({done:{aliceOnly:true},known:{爱:true}})}));
   localStorage.setItem('mock-cloud:users/bob/chines/data',JSON.stringify({state:JSON.stringify({done:{bobOnly:true},known:{你:true}})}));
  });
  const page=await context.newPage();page.on('pageerror',e=>{errors.push(e.message);console.error('Erro de JavaScript:',e.message)});page.on('dialog',d=>d.accept());
  await page.goto(url);await page.waitForFunction(()=>typeof window.fbIn==='function');
  assert.equal(await page.evaluate(()=>mcScope),'guest');
  assert.equal(await page.evaluate(()=>!!S.done.legacyOnly),false);
  // Mobile dictionary shows the real bridge vocabulary without changing classic level counts.
  await page.setViewportSize({width:393,height:873});
  await page.evaluate(()=>go('dicionario'));
  assert.equal(await page.locator('.palavra-card').count(),0);
  // New Library and Hanzi: real taps with mobile viewport, then check exercise and link.
  await page.evaluate(()=>go('mais'));
  await page.getByRole('button',{name:/Hanzi — Estrutura e Lógica/}).click();
  await page.getByRole('heading',{name:'Hanzi — Estrutura e Lógica'}).waitFor();
  await page.getByText('Posição e transformação',{exact:true}).click();
  await page.getByText('阜 / 邑 → 阝',{exact:true}).waitFor();
  await page.getByText('Ordem e formação de palavras',{exact:true}).click();
  await page.getByRole('button',{name:'牛奶',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('#q')?.value==='牛奶');
  await page.evaluate(()=>go('mais'));
  await page.getByRole('button',{name:/Hanzi — Estrutura e Lógica/}).click();
  await page.getByRole('button',{name:'Desafio de lógica',exact:true}).click();
  await page.getByRole('heading',{name:'Desafio de lógica',exact:true}).waitFor();
  await page.getByRole('button',{name:'忄',exact:true}).click();
  await page.getByText('Correto!',{exact:true}).waitFor();
  assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem(mcScopedKey('meuChinesHanziLogica'))||'{}')['left-heart']?.ok));
  await page.evaluate(()=>go('estudos'));
  await page.getByRole('heading',{name:'Hanzi em 1 minuto'}).waitFor();
  await page.getByText('Prática',{exact:true}).click();
  await page.getByRole('button',{name:/Treino de ouvido/}).click();
  await page.getByRole('heading',{name:/Treino de ouvido dos tons/}).waitFor();
  await page.evaluate(()=>go('mais'));
  assert.equal(await page.getByRole('button',{name:/Dicas e anotações/}).count(),0);
  await page.evaluate(()=>go('dicas'));assert.equal(await page.evaluate(()=>tab),'mais');
  await page.evaluate(()=>{query='';filterHsk='todos';go('dicionario')});
  // Real dictionary input, ranking and opening the supplemental card.
  const beforeSearch=await page.evaluate(()=>JSON.stringify([S.done,S.known,S.fav,S.wordStatus,S.provinhas]));
  for(const [term,zh,meaning] of [['shang','上','em cima'],['men','们','sufixo de plural'],['mén','门','porta'],['superior','上','superior']]){
   await page.locator('#q').fill(term);
   const result=page.locator('.palavra-card').first();
   await page.waitForFunction(expected=>document.querySelector('.palavra-card .hanzi')?.textContent===expected,zh);
   assert.match(await result.locator('.palavra-significado').textContent(),new RegExp(meaning));
  }
  await page.locator('#q').fill('men');
  await page.waitForFunction(()=>document.querySelector('.palavra-card .hanzi')?.textContent==='们');
  await page.locator('.palavra-card').first().click();
  await page.getByRole('button',{name:'☆ Favoritar'}).waitFor();
  assert.ok(await page.locator('.big').filter({hasText:'们'}).count());
  assert.equal(await page.evaluate(()=>JSON.stringify([S.done,S.known,S.fav,S.wordStatus,S.provinhas])),beforeSearch);
  await page.getByRole('button',{name:'← Voltar pras Palavras'}).click();
  await page.locator('#q').fill('怎');
  await page.waitForFunction(()=>document.querySelector('.palavra-card .hanzi')?.textContent==='怎');
  await page.locator('.palavra-card').first().click();
  await page.getByText('como; de que maneira',{exact:true}).waitFor();
  await page.getByRole('button',{name:'← Resultados',exact:true}).click();
  assert.equal(await page.locator('#q').inputValue(),'怎');
  await page.locator('#q').fill('氵');
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('.palavra-card')).some(e=>e.textContent.includes('Radical')));
  await page.locator('.palavra-card').filter({hasText:'Radical'}).first().click();
  await page.getByText(/Radical Kangxi/).waitFor();
  await page.getByRole('button',{name:'← Resultados',exact:true}).click();
  await page.locator('#q').fill('');
  await page.waitForFunction(()=>document.querySelectorAll('.palavra-card').length===0);
  assert.ok(await page.evaluate(()=>[1,2,3,4,5,6,7,8,9].every(hskAberto)));
  await page.getByText('Filtrar por nível',{exact:true}).click();
  await page.getByRole('button',{name:'HSK 6',exact:true}).click();
  await page.waitForFunction(()=>document.querySelectorAll('.palavra-card').length>0);
  await page.locator('.palavra-card').first().click();
  await page.getByRole('button',{name:'Marcar "já sei"',exact:true}).waitFor();
  await page.getByRole('button',{name:'← Voltar pras Palavras'}).click();
  await page.locator('#q').fill('x');
  await page.locator('#q').fill('');
  await page.waitForFunction(()=>document.querySelectorAll('.palavra-card').length===0);


  await page.getByText('Filtrar por nível',{exact:true}).click();
  await page.getByRole('button',{name:'HSK 7–9',exact:true}).click();
  await page.getByRole('heading',{name:'Preparação avançada · HSK 7–9'}).waitFor();
  assert.ok(await page.locator('.palavra-card').count()>=25);
  await page.locator('.palavra-card').filter({hasText:'论证'}).click();
  assert.ok(await page.locator('.card').filter({hasText:'论证'}).count());
  await page.evaluate(()=>{openWord=null;go('provinha')});
  await page.getByText('Preparação HSK 7–9',{exact:true}).waitFor({state:'attached'});
  assert.equal(await page.locator('#mcPerformance').evaluate(e=>e.open),true);
  assert.equal(await page.locator('#mcMonthResults').evaluate(e=>e.open),true);
  await page.locator('#mcMonthResults > summary').click();
  assert.equal(await page.locator('#mcMonthResults').evaluate(e=>e.open),false);
  await page.locator('#mcMonthResults > summary').click();
  await page.locator('#mcExamMonth').waitFor();
  assert.ok(await page.locator('#mcMonthResults').evaluate(e=>e.open));
  await page.evaluate(()=>{S.provinhas=[{data:hojeStr(),tipo:'semanal',nota:8,acertos:8,total:10,tentativa:1,resultado:'aprovada'}];render()});
  await page.locator('.mc-exam-row').filter({hasText:'Prova semanal'}).waitFor();
  assert.equal(await page.locator('.mc-exam-grade strong').textContent(),'8,0');
  await page.evaluate(()=>{S.provinhas=[];render()});
  await page.evaluate(()=>go('caderno'));
  assert.equal(await page.evaluate(()=>tab),'estudos');
  await page.evaluate(()=>{cadNivel=7});assert.ok(await page.evaluate(()=>cadLista().length)>=60);
  await page.evaluate(()=>{cadNivel=1;go('regrinhas')});
  await page.getByRole('button',{name:/Ponte avançada.*HSK 7–9/}).click();
  await page.getByRole('button',{name:/并非、未必/}).click();
  await page.getByRole('heading',{name:/并非、未必/}).waitFor();
  await page.evaluate(()=>go('aulas'));
  await page.getByText('HSK 8 · aprofundamento',{exact:false}).first().waitFor();
  await page.getByText('HSK 9 · integração',{exact:false}).first().waitFor();
  assert.equal(await page.evaluate(()=>window.__curso433.lessons().length),49);
  assert.equal(await page.evaluate(()=>{const c=window.__curso433,l=c.lessons().find(x=>x.id==='av8-escuta-entrevista');return c.questions(l).filter(q=>q.id.endsWith('advanced-context')&&q.audio.length>50).length}),1);
  await page.evaluate(()=>go('estudos'));
  await page.getByText('Prática',{exact:true}).waitFor();
  if(!await page.locator('#mcPratica').evaluate(e=>e.open))await page.getByText('Prática',{exact:true}).click();
  await page.getByRole('button',{name:/Diagnóstico adaptativo/}).waitFor();
  assert.equal(await page.getByRole('heading',{name:'Meu estudo de hoje',exact:true}).count(),0);
  await page.evaluate(()=>go('inicio'));
  await page.getByRole('heading',{name:'Meu estudo de hoje',exact:true}).waitFor();
  await page.getByRole('heading',{name:'Aprender a aprender',exact:true}).waitFor();
  assert.equal(await page.locator('.mc-focus-button').count(),1);
  assert.equal(await page.locator('#app input[type=checkbox]').count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  // Synthetic progress: test the actual CTA from Início, without modifying real user data.
  const saved=await page.evaluate(()=>JSON.stringify(S));
  await page.evaluate(()=>{S.srs.hoje={data:hojeStr(),fila:[],feitas:{}};S.srs.itens={};delete S.known['的'];delete S.known['我'];delete S.wordStatus['的'];delete S.wordStatus['我'];S.cursoEventos=[{kind:'core-plan',id:'test-core-plan',day:hojeStr(),ts:1,targets:['的','我']}];go('inicio')});
  await page.getByRole('button',{name:'Começar vocabulário',exact:true}).click();
  await page.getByRole('heading',{name:'Aprender em contexto'}).waitFor();
  assert.equal(await page.locator('.flash .hanzi').first().textContent(),'的');
  await page.getByRole('button',{name:'Continuar',exact:true}).click();
  await page.getByRole('button',{name:'Continuar',exact:true}).click();
  await page.getByRole('heading',{name:'Lembrar sem olhar'}).waitFor();
  assert.equal(await page.locator('.flash .pinyin').count(),0);
  await page.getByRole('button',{name:'Conferir',exact:true}).click();
  assert.ok(await page.locator('.flash .pinyin').count());
  await page.getByRole('button',{name:'Lembrei sem ajuda',exact:true}).click();
  await page.getByRole('button',{name:'Conferir',exact:true}).click();
  await page.getByRole('button',{name:'Preciso reforçar',exact:true}).click();
  await page.getByRole('heading',{name:'Meu estudo de hoje',exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>S.cursoEventos.filter(e=>e.kind==='core-recall').length),2);
  assert.ok(await page.evaluate(()=>S.srs.itens['的'].due>hojeStr()&&S.srs.itens['我'].due>hojeStr()&&S.srs.itens['我'].etapa===0));
  // Test a real SRS card: hanzi appears before pinyin and meaning.
  await page.evaluate(()=>{S.srs.hoje={data:hojeStr(),fila:['的'],feitas:{}};go('srs')});
  assert.equal(await page.locator('.flash .hanzi').first().textContent(),'的');
  assert.equal(await page.locator('.flash .pinyin').count(),0);
  await page.getByRole('button',{name:'Virar cartão',exact:true}).click();
  assert.ok(await page.locator('.flash .pinyin').count());
  await page.evaluate(()=>{S.srs.hoje={data:hojeStr(),fila:[],feitas:{}};go('inicio')});
  // Depending on older real evidence, the next priority can be targeted instead of the next lesson.
  assert.ok(await page.locator('.mc-focus-button').count()===1);
  // Now exercise the original lesson CTA with the core task already satisfied by reviews (no new block).
  await page.evaluate(()=>{S.cursoEventos=S.cursoEventos.map(e=>e.kind==='core-recall'?{...e,mode:'review'}:e);go('inicio')});
  await page.getByRole('button',{name:'Continuar aula',exact:true}).click();
  assert.equal(await page.evaluate(()=>tab),'aulas');
  await page.evaluate(()=>{const c=window.__curso433,q=c.questions(c.lessons()[0])[0];S.cursoEventos=[{id:'coach-test',kind:'answer',qid:q.id,skill:q.skill,lesson:q.lesson,ok:false,ts:1,day:'2000-01-01'}];go('inicio')});
  await page.getByRole('button',{name:'Reforçar esta habilidade',exact:true}).click();
  await page.getByText('Revisar meus erros',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Sair',exact:true}).click();
  await page.evaluate(raw=>{S=JSON.parse(raw);save();go('inicio')},saved);
  // Retired writing routes redirect, and historical records do not create study tasks.
  await page.evaluate(()=>{S.paperWritingEvents=[{id:'old-paper-test',char:'人',rating:1,mode:'copia',ts:1,date:hojeStr(),due:hojeStr(),technical:{score:6}}];go('treino')});
  assert.equal(await page.evaluate(()=>tab),'estudos');
  assert.equal(await page.getByRole('button',{name:/Escrita no papel|Concluir prática/}).count(),0);
  await page.evaluate(()=>{go('provinha')});
  assert.equal(await page.getByText('Escrita no papel',{exact:true}).count(),0);
  await page.evaluate(()=>{const l=window.__curso433.lessons()[0];window.cursoOpen(l.id,'paper')});
  await page.getByRole('heading',{name:'Miniavaliação',exact:true}).waitFor();
  assert.equal(await page.getByRole('button',{name:'No papel',exact:true}).count(),0);
  assert.equal(await page.evaluate(()=>S.paperWritingEvents[0].technical.score),6);
  await page.evaluate(raw=>{S=JSON.parse(raw);treinoCustom=null;save();go('inicio')},saved);



  await page.evaluate(async()=>{
   S.done.guestOnly=true;save();
   const put=(name,store,key,value,keyPath)=>new Promise((resolve,reject)=>{let req=indexedDB.open(name,1);req.onupgradeneeded=()=>{if(keyPath)req.result.createObjectStore(store,{keyPath});else req.result.createObjectStore(store)};req.onerror=()=>reject(req.error);req.onsuccess=()=>{let db=req.result,tx=db.transaction(store,'readwrite'),st=tx.objectStore(store);if(keyPath)st.put(value);else st.put(value,key);tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>reject(tx.error)}});
   await put('meuChinesVoz','gravacoes','legacy-voice',new Blob(['voz-teste'],{type:'audio/webm'}));
   await put('meu-chines-dicas-audio','audios','legacy-audio',{id:'legacy-audio',blob:new Blob(['audio-teste']),subiu:true},'id');
  });
  await page.evaluate(()=>go('config'));
  await page.locator('#fbEmail').fill('alice@example.invalid');await page.locator('#fbPass').fill('mock');
  await page.locator('#fbEntrar').click();
  await page.waitForFunction(()=>typeof mcScope!=='undefined'&&typeof S!=='undefined'&&mcScope==='uid:alice'&&S.done.aliceOnly);
  assert.equal(await page.evaluate(()=>!!S.done.guestOnly||!!S.done.legacyOnly),false);
  await page.waitForFunction(()=>window.mockSnapshots?.['users/alice/chinesPaperReviews']);
  await page.evaluate(()=>{const r={id:'paperchat-alice-test',date:hojeStr(),char:'你',mode:'copia',evidence:'foto',criteria:{forma:2,proporcao:1,posicao:2,tracos:null,legibilidade:1},observation:'Ajustar espaço'};const cb=window.mockSnapshots['users/alice/chinesPaperReviews'];cb({docChanges:()=>[{type:'added',doc:{data:()=>({record:JSON.stringify(r)})}}]});});
  await page.waitForFunction(()=>S.paperChatEvaluations?.length===1);
  assert.equal(await page.evaluate(()=>S.done.aliceOnly),true);

  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('meuChines')).done.legacyOnly),true);
  await page.evaluate(()=>{S.done.aliceNew=true;save();mapaSalvar({dia:hojeStr(),hist:{爱:{etapa:2}}});return recDb().then(db=>{db.close()})});
  await page.evaluate(()=>go('config'));
  await page.locator('button', {hasText:'Sair'}).click();
  await page.waitForFunction(()=>typeof mcScope!=='undefined'&&typeof S!=='undefined'&&mcScope==='guest'&&S.done.guestOnly);
  assert.equal(await page.evaluate(()=>!!S.done.aliceNew),false);
  await page.evaluate(()=>go('config'));
  await page.locator('#fbEmail').fill('bob@example.invalid');await page.locator('#fbPass').fill('mock');
  await page.locator('#fbEntrar').click();
  await page.waitForFunction(()=>typeof mcScope!=='undefined'&&typeof S!=='undefined'&&mcScope==='uid:bob'&&S.done.bobOnly);
  assert.equal(await page.evaluate(()=>S.paperChatEvaluations?.length||0),0);
  await page.waitForFunction(()=>window.mockSnapshots?.['users/bob/chinesPaperReviews']);
  assert.equal(await page.evaluate(()=>!!window.mockSnapshots['users/alice/chinesPaperReviews']),false);
  assert.equal(await page.evaluate(()=>S.paperChatEvaluations?.length||0),0);

  assert.equal(await page.evaluate(()=>!!S.done.aliceOnly||!!S.done.aliceNew||!!S.done.guestOnly||!!S.done.legacyOnly),false);
  assert.equal(await page.evaluate(()=>!!mapaEstado().hist['爱']),false);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('meuChines:v1:uid:alice')).done.aliceNew),true);
  // Recovery requires explicit consent; importing legacy is additive and original stays.
  await page.evaluate(()=>go('config'));
  await page.evaluate(()=>window.mcRecoverPrevious('legacy'));
  assert.equal(await page.evaluate(()=>S.done.legacyOnly&&S.done.bobOnly),true);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('meuChines')).done.legacyOnly),true);
  assert.equal(await page.evaluate(()=>!!mapaEstado().hist['历史']),true);
  assert.equal(await page.evaluate(async()=>{let r=await mcReadDbRecords(mcScopedKey('meuChinesVoz'),'gravacoes',null);return await r.find(x=>x[0]==='legacy-voice')[1].text()}),'voz-teste');
  assert.equal(await page.evaluate(async()=>{let r=await mcReadDbRecords(mcScopedKey('meu-chines-dicas-audio'),'audios','id');let a=r.find(x=>x[0]==='legacy-audio')[1];return !a.subiu&&await a.blob.text()==='audio-teste'}),true);
  assert.equal(await page.evaluate(async()=>{let r=await mcReadDbRecords('meuChinesVoz','gravacoes',null);return await r.find(x=>x[0]==='legacy-voice')[1].text()}),'voz-teste');
  await page.locator('button', {hasText:'Sair'}).click();
  await page.waitForFunction(()=>typeof mcScope!=='undefined'&&typeof S!=='undefined'&&mcScope==='guest');
  // Alice returns: cannot claim Bob's recovery source, retains her own progress.
  await page.evaluate(()=>go('config'));
  await page.locator('#fbEmail').fill('alice@example.invalid');await page.locator('#fbPass').fill('mock');await page.locator('#fbEntrar').click();
  await page.waitForFunction(()=>typeof mcScope!=='undefined'&&typeof S!=='undefined'&&mcScope==='uid:alice'&&S.done.aliceNew);
  assert.equal(await page.evaluate(()=>S.paperChatEvaluations?.length),1);
  await page.evaluate(()=>go('config'));
  await page.evaluate(()=>window.mcRecoverPrevious('legacy'));
  assert.equal(await page.evaluate(()=>!!S.done.legacyOnly),false);
  assert.equal(await page.evaluate(()=>!!mapaEstado().hist['爱']),true);
  assert.deepEqual(errors,[]);
  assert.equal(await page.evaluate(async()=>!(await mcReadDbRecords(mcScopedKey('meuChinesVoz'),'gravacoes',null)).some(x=>x[0]==='legacy-voice')),true);
  // New learning areas through actual clicks, using Alice only.
  await page.evaluate(()=>go('diagnostico'));await page.getByRole('button',{name:'Iniciar diagnóstico'}).click();
  for(let i=0;i<12;i++){const skip=page.getByRole('button',{name:'Não consegui ouvir'});if(await skip.count())await skip.click();else await page.getByRole('button',{name:'Ainda não sei'}).click()}
  assert.equal(await page.evaluate(()=>S.diagnosticEvents[0].version),2);
  assert.equal(await page.evaluate(()=>S.diagnosticEvents[0].items.length),12);
  assert.equal(await page.evaluate(()=>S.diagnosticEvents.length),1);
  await page.getByRole('heading',{name:'Resultado do diagnóstico'}).waitFor({state:'visible',timeout:5000}).catch(e=>{throw Error('Diagnóstico não renderizado: '+errors.join('; ')+' '+e.message)});
  await page.evaluate(()=>go('conversacao'));await page.getByRole('button',{name:/Pedir um café/}).click();
  for(let i=0;i<3;i++){await page.getByRole('button',{name:'Conferir modelo'}).click();await page.getByRole('button',{name:'Consegui sem ajuda'}).click()}
  assert.equal(await page.evaluate(()=>S.conversationEvents.length),1);
  await page.getByRole('heading',{name:'Conversa concluída'}).waitFor({state:'visible',timeout:5000}).catch(e=>{throw Error('Conversa não renderizada: '+errors.join('; ')+' '+e.message)});
  assert.deepEqual(errors,[]);
  // Real service worker with guest data: cached app loads and saves after network goes offline.
  const offline=await browser.newContext({serviceWorkers:'allow'});
  await offline.route('**/*',async route=>{if(route.request().url().startsWith(url))return route.continue();return route.abort()});
  const off=await offline.newPage();await off.goto(url);await off.evaluate(()=>navigator.serviceWorker.ready);
  await off.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await off.evaluate(()=>{S.done.offlineSeed=true;save()});
  await offline.setOffline(true);await off.reload({waitUntil:'domcontentloaded'});
  await off.waitForFunction(()=>!!S.done.offlineSeed);
  await off.evaluate(()=>{S.done.offlineNew=true;save()});
  assert.equal(await off.evaluate(()=>JSON.parse(localStorage.getItem(mcScopedKey('meuChines'))).done.offlineNew),true);
  await offline.close();
  // A previously authenticated account must be usable offline after a reload.
  // Server state is simulated; this never touches Firebase production or real user data.
  const signedOffline=await browser.newContext({serviceWorkers:'allow',viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await signedOffline.route('**/*',async route=>{const u=route.request().url();if(u.startsWith(url))return route.continue();for(const [name,body] of [['firebase-app.js',appModule],['firebase-auth.js',authModule],['firebase-firestore.js',fireModule]])if(u.endsWith(name))return route.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body});return route.abort()});
  await signedOffline.addInitScript(()=>{if(localStorage.getItem('offline-account-seeded'))return;localStorage.setItem('offline-account-seeded','1');localStorage.setItem('mock-auth','alice');localStorage.setItem('meuChines:conta:v1','uid:alice');localStorage.setItem('mock-cloud:users/alice/chines/data',JSON.stringify({state:JSON.stringify({done:{cloudOnly:true}})}))});
  const so=await signedOffline.newPage();await so.goto(url);await so.waitForFunction(()=>typeof window.S!=='undefined'&&S.done.cloudOnly&&!!navigator.serviceWorker.controller);
  await signedOffline.setOffline(true);await so.waitForFunction(()=>!navigator.onLine);
  await so.evaluate(()=>{S.done.offlineAccountOnly=true;save()});
  await so.reload({waitUntil:'domcontentloaded'});await so.waitForFunction(()=>typeof window.S!=='undefined'&&S.done.offlineAccountOnly);
  assert.equal(await so.evaluate(()=>mcScope),'uid:alice');
  // A fresh document can temporarily report a different network flag in headless Chromium.
  // Check the actual local app availability and that a never-cached request fails independently.
  console.log('Offline after reload:',await so.evaluate(()=>({online:navigator.onLine,hidden:document.getElementById('app').hidden,gate:document.querySelector('#mcAccountGate p')?.textContent})));
  assert.equal(await so.evaluate(async()=>{try{await fetch('/uncached-offline-probe-467',{cache:'no-store'});return false}catch(_){return true}}),true);
  await so.waitForFunction(()=>!document.getElementById('app').hidden);
  await so.evaluate(()=>{S.done.offlineAfterReload=true;save();localStorage.setItem('mock-cloud:users/alice/chines/data',JSON.stringify({state:JSON.stringify({done:{cloudOnly:true,otherDevice:true}})}))});
  await signedOffline.setOffline(false);
  await so.waitForFunction(()=>typeof window.S!=='undefined'&&S.done.otherDevice&&S.done.offlineAccountOnly&&S.done.offlineAfterReload);
  assert.equal(await so.evaluate(()=>{const c=JSON.parse(JSON.parse(localStorage.getItem('mock-cloud:users/alice/chines/data')).state).done;return !!(c.cloudOnly&&c.otherDevice&&c.offlineAccountOnly&&c.offlineAfterReload)}),true);
  await signedOffline.close();
  console.log('PASS: conta fictícia em viewport móvel: abre offline, preserva estudo após recarga e reúne alterações do outro aparelho ao reconectar.');

  console.log('PASS: Chromium: mídia migrada sem remover originais; diagnóstico e conversação; service worker e progresso offline.');
  console.log('PASS: Chromium: visitante / Alice / Bob / retorno / recuperação explícita / dados legados preservados / mapa isolado.');
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
