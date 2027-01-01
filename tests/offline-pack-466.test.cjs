const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const app='https://example.test/Meu-Chines/',sw=fs.readFileSync('sw.js','utf8');
function boot(failPath){
 const tables=new Map(),events={},fetches=[],deleted=[];
 const key=x=>typeof x==='string'?new URL(x,app).href:x.url||x.href;
 const open=async n=>{if(!tables.has(n))tables.set(n,new Map());let t=tables.get(n);return {match:async x=>t.get(key(x)),put:async(x,v)=>t.set(key(x),v),keys:async()=>[...t.keys()].map(url=>({url})),add:async x=>{if(failPath&&key(x).endsWith(failPath))throw Error("network");t.set(key(x),{ok:true});fetches.push(key(x))}}};
 const caches={open,keys:async()=>[...tables.keys()],delete:async n=>{deleted.push(n);return tables.delete(n)},match:async x=>{for(const n of tables.keys()){const a=await (await open(n)).match(x);if(a)return a}}};
 const self={location:{href:app+'sw.js',origin:'https://example.test'},addEventListener:(k,cb)=>events[k]=cb,skipWaiting(){},clients:{claim:async()=>{}}};
 vm.runInNewContext(sw,{self,caches,URL,Request,Response,fetch:async u=>{fetches.push(key(u));return {ok:true,clone(){return this}}}});
 async function fire(n,data={}){let pending;events[n]({...data,waitUntil:p=>pending=p});await pending}
 return {open,fire,fetches,deleted};
}
test('instala o núcleo primeiro, preserva pacotes anteriores e nunca migra o índice antigo',async()=>{
 const e=boot(),old=await e.open('meu-chines-v104'),detail=await e.open('meu-chines-hanzi-v1');
 await old.put('tracos-hsk123456-0.json',{old:true});await detail.put('hanzi-dados-00.json',{detail:true});await detail.put('hanzi-index.json',{stale:true});
 await e.fire('install');assert.ok(!e.fetches.some(x=>x.includes('tracos-hsk123456-')));assert.ok(e.fetches.some(x=>x.endsWith('index.html')));
 await e.fire('activate');assert.deepEqual(await (await e.open('meu-chines-medium-v1')).match('tracos-hsk123456-0.json'),{old:true});
 assert.deepEqual(await (await e.open('meu-chines-hanzi-v3')).match('hanzi-dados-00.json'),{detail:true});
 assert.equal(await (await e.open('meu-chines-hanzi-v3')).match('hanzi-index.json'),undefined);
 await e.fire('message',{data:{type:'MC_OFFLINE_PREPARE'}});
 assert.ok(e.fetches.some(x=>x.endsWith('historinhas-hsk456.json')));
 assert.ok(!e.fetches.some(x=>x.endsWith('tracos-hsk123456-0.json')));
});

test('atualização incompleta falha a instalação sem apagar a versão anterior',async()=>{const e=boot('index.html');const old=await e.open('meu-chines-v105');await old.put('index.html',{previous:true});await assert.rejects(e.fire('install'));assert.deepEqual(await old.match('index.html'),{previous:true});assert.deepEqual(e.deleted,[])});
