const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'portugues-mandarim.js'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
// Expose lexical functions only in the test VM. The shipped script has no debug API.
const code=source.replace(/\}\)\(\);\s*$/,'window.__test={LESSONS,refs,search,getPrefs,updatePrefs,countStats,home,detail,quiz,finish,openLesson,start,click,returnHome,getMode:()=>mode,getSession:()=>session,select:id=>{selected=id},setSearch:(s,f=false,a=false)=>{query=s;favOnly=f;showAll=a},setScopeRoot:r=>{root=r},sanitize};})();');
assert.notEqual(code,source);
function setup(){
 let scope='guest';const data=new Map(),events={},fakeRoot={isConnected:false,contains:()=>true};
 const w={mcScopedKey:b=>b+':v1:'+scope,mcSwitching:false,mcStateBlocked:false,scrollTo(){},go(){}};
 const document={getElementById(){return null}};
 const c=vm.createContext({window:w,document,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},console});
 vm.runInContext(code,c);const a=w.__test;a.setScopeRoot(fakeRoot);
 function press(action,extra={}){const btn={dataset:{ptAction:action,...extra},disabled:false};a.click({target:{closest:()=>btn}})}
 return {a,data,w,press,scope(s){scope=s}};
}
const plain=x=>JSON.parse(JSON.stringify(x));
test('15 aulas completas, 75 explicações, 60 exemplos e 130 questões únicas com resposta',()=>{
 const {a}=setup();assert.equal(a.LESSONS.length,15);assert.equal(a.LESSONS.reduce((n,l)=>n+l.points.length,0),75);
 assert.equal(a.LESSONS.reduce((n,l)=>n+l.examples.length,0),60);assert.equal(a.refs.length,130);assert.equal(new Set(a.refs.map(x=>x.key)).size,130);
 for(const l of a.LESSONS){assert.ok(l.title&&l.rule&&l.goal&&l.mistake&&l.aliases);for(const e of l.examples){assert.equal(e.length,3);assert.match(e[0],/[\u3400-\u9fff]/);assert.ok(e.every(Boolean))}for(const q of l.qs)assert.ok(q.length===2&&q.every(Boolean))}
});
test('busca sem acento, expressão natural, caractere e pinyin; sem resultado válido',()=>{
 const {a}=setup();
 for(const [q,id] of [['substantivo',2],['o que é um substantivo?',2],['adverbio',6],['pronome possessivo',3],['A-não-A',9],['吗',9],['shi',5],['得',11]])assert.ok(a.search(q).some(r=>r.l.id===id),q);
 assert.equal(a.search('substantivo')[0].l.id,2);assert.equal(a.search('o que é um substantivo?')[0].l.id,2);assert.equal(a.search('adverbio')[0].l.id,6);
 assert.equal(a.search('inexistenteZZZ').length,0);assert.equal(a.search('').length,15);
});
test('todos os exercícios com revelação, avaliação, navegação e resultado; HSK intocado',()=>{
 const e=setup(),a=e.a;e.data.set('meuChines:v1:guest','{"done":{"tons":true},"known":{"你":true}}');
 let n=0;
 for(const lesson of a.LESSONS){
  a.openLesson(lesson.id,-1);assert.match(a.detail(),/mcpt-fold/);assert.match(a.detail(),/Erro comum/);
  e.press('start');const session=a.getSession();assert.equal(session.items.length,lesson.qs.length);
  for(let j=0;j<lesson.qs.length;j++){
   assert.doesNotMatch(a.quiz(),/Resposta comentada/);assert.match(a.quiz(),/Conferir resposta/);
   e.press('mark',{value:'right'});assert.equal(Object.keys(session.marks).length,j,'cannot mark before reveal');
   e.press('next');assert.equal(session.idx,j,'cannot skip');
   e.press('reveal');assert.match(a.quiz(),/Resposta comentada/);assert.ok(a.quiz().includes('Acertei'));
   e.press('mark',{value:'right'});assert.equal(session.marks[session.items[j].key],'right');
   e.press('next');n++;
  }
  assert.equal(a.getMode(),'finish');assert.match(a.finish(),/10,0/);
 }
 assert.equal(n,130);assert.equal(a.countStats(a.getPrefs()).right,130);
 assert.equal(e.data.get('meuChines:v1:guest'),'{"done":{"tons":true},"known":{"你":true}}');
});
test('favoritos, questão incorreta e revisão persistem e ficam isolados por conta',()=>{
 const e=setup(),a=e.a;
 a.openLesson(2,0);e.press('favorite');assert.equal(a.getPrefs().fav[2],true);
 e.press('start');e.press('reveal');e.press('mark',{value:'review'});
 assert.equal(a.getPrefs().marks['2:0'],'review');assert.equal(a.countStats(a.getPrefs()).review,1);
 a.returnHome();e.press('review');assert.equal(a.getSession().items.length,1);
 e.press('reveal');e.press('mark',{value:'right'});e.press('next');assert.equal(a.getMode(),'finish');assert.equal(a.countStats(a.getPrefs()).review,0);
 e.scope('uid:alice');assert.deepEqual(plain(a.getPrefs()),{fav:{},marks:{}});
 a.updatePrefs(p=>{p.fav[5]=true});e.scope('uid:bob');assert.deepEqual(plain(a.getPrefs()),{fav:{},marks:{}});
 e.scope('guest');assert.equal(a.getPrefs().fav[2],true);assert.equal(a.getPrefs().marks['2:0'],'right');assert.equal(a.getPrefs().fav[5],undefined);
 e.w.mcSwitching=true;assert.equal(a.updatePrefs(p=>{p.fav[3]=true}),false);assert.deepEqual(plain(a.getPrefs()),{fav:{},marks:{}});
 e.w.mcSwitching=false;assert.equal(a.getPrefs().fav[3],undefined);
});
test('entrada em Estudos, lazy loader, seleção de menu e versão sem alterações do armazenamento principal',()=>{
 assert.match(html,/id="mcPratica"(?: open)?><summary>Prática<\/summary>[^\n]+link434\('portugues','Português para Mandarim'/);
 assert.match(html,/var estudo=\['estudos','portugues','diagnostico'/);
 assert.match(html,/if\(tab==='portugues'\)\{abrirPortugues450\(a\);return\}/);
 assert.match(html,/s.src='portugues-mandarim.js'/);
 assert.match(html,/<meta name="app-version" content="\d+\.\d+">/);
 assert.doesNotMatch(source,/\bfbSave\b|\bS\.done\b|\bS\.provinhas\b/);
});
test('serviço offline inclui módulo no cache de instalação e atende o pedido sem rede',async()=>{
 const events={},cached=new Map(),cacheName=(sw.match(/const CACHE='(meu-chines-v\d+)'/)||[])[1];
 const cache={add:async req=>{assert.equal(req.cache,'reload');const a=new URL(req.url).pathname.slice(1);cached.set(a,{ok:true,offline:a})},match:async req=>cached.get(typeof req==='string'?req:new URL(req.url).pathname.slice(1)),put:async()=>{}};
 const context=vm.createContext({URL,Request,Response,Promise,setTimeout,fetch:async()=>{throw Error('offline')},caches:{open:async name=>{assert.equal(name,cacheName);return cache},keys:async()=>[],match:cache.match,delete:async()=>{}},self:{location:{origin:'https://local.test',href:'https://local.test/sw.js'},addEventListener:(k,fn)=>events[k]=fn,skipWaiting(){},clients:{claim(){}}}});
 vm.runInContext(sw,context);
 let install;events.install({waitUntil:p=>{install=p}});await install;
 assert.ok(cached.has('portugues-mandarim.js'));assert.ok(cached.has('hanzi-biblioteca.js'));
 let response;events.fetch({request:{url:'https://local.test/portugues-mandarim.js',method:'GET',mode:'cors'},respondWith:p=>{response=p}});
 assert.equal((await response).offline,'portugues-mandarim.js');
 events.fetch({request:{url:'https://local.test/notifications.js',method:'GET',mode:'cors'},respondWith:p=>{response=p}});
 assert.equal((await response).offline,'notifications.js');
 events.fetch({request:{url:'https://local.test/hanzi-biblioteca.js?v=454',method:'GET',mode:'cors'},respondWith:p=>{response=p}});
 assert.equal((await response).offline,'hanzi-biblioteca.js');
});
