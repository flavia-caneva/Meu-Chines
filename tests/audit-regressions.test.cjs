const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function context(start,end,extras={}){
 const ctx=vm.createContext(extras);let a=html.indexOf(start),b=html.indexOf(end,a);
 assert.ok(a>=0&&b>a);vm.runInContext(html.slice(a,b),ctx);return ctx;
}
const json=x=>JSON.parse(JSON.stringify(x));
test('SRS: tentativa recente com erro não herda etapa nem prazo antigo',()=>{
 const c=context('function unirClonar(','/* ===== 🗑️ Dica apagada');
 const old={etapa:5,due:'2027-01-20',ultima:'2026-12-25',erros:1,updatedAt:100};
 const recent={etapa:0,due:'2026-12-27',ultima:'2026-12-26',erros:2,updatedAt:200};
 for(const [a,b] of [[old,recent],[recent,old]]) assert.deepEqual(json(c.unirValores(a,b,'srs.itens.你')),recent);
});
test('SRS: legado com tentativas no mesmo dia prefere revisão mais cedo',()=>{
 const c=context('function unirClonar(','/* ===== 🗑️ Dica apagada');
 const a={etapa:3,due:'2027-01-04',ultima:'2026-12-26',erros:0},b={etapa:0,due:'2026-12-27',ultima:'2026-12-26',erros:1};
 assert.deepEqual(json(c.unirValores(a,b,'srs.itens.你')),b);
 assert.deepEqual(json(c.unirValores(b,a,'srs.itens.你')),b);
});
test('pinyin: mantém a distinção u/ü e aceita v como ü',()=>{
 const c=context('function ditadoNorm(','function ditadoOpcoes(');
 assert.equal(c.ditadoNorm('nǚ'),'nv');assert.equal(c.ditadoNorm('nü'),'nv');assert.equal(c.ditadoNorm('nv'),'nv');
 assert.notEqual(c.ditadoNorm('nǔ'),c.ditadoNorm('nǚ'));
});
test('progresso: disponibilidade para consulta não equivale a nível comprovado',()=>{
 let passed=1;
 const c=context('function nivelAtual(','function checarDesbloqueio(',{podeAbrir:n=>n<=passed,hskAberto:()=>true});
 assert.equal(c.nivelAtual(),1);passed=3;assert.equal(c.nivelAtual(),3);
});
test('caligrafia: prática sem avaliação e compatibilidade com registros antigos',()=>{
 const c=context('function paperIsPractice(','function paperLatest(');
 const base={char:'你',ts:1,due:'2027-01-03'};
 assert.equal(c.paperValid({...base,kind:'practice',rating:null}),true);
 assert.equal(c.paperValid({...base,rating:2}),true);
 assert.equal(c.paperValid({...base,rating:null}),false);
 assert.equal(c.paperValid({...base,rating:4}),false);
 assert.equal(c.paperIsPractice({...base,rating:2}),false);
 assert.match(html,/vTreino=function\(\)\{return vEstudos\(\)\}/);
});
test('dicionário: apóstrofos são dados, não código interpolado',()=>{
 let got;
 const c=context('function mcOpenStrokeWord(','function fichaTrac(',{DATA:{words:[{zh:'女儿',pinyin:"nǚ'ér",pt:"filha d'água"}]},showStrokes:(...x)=>got=x});
 c.mcOpenStrokeWord(0);assert.deepEqual(got,['女儿',"nǚ'ér","filha d'água"]);
});
test('backup: rejeita estado remoto de tipo inválido ou chaves perigosas',()=>{
 const c=context('function estadoValido(','function importarBackup(');
 assert.equal(c.estadoValido({done:{}}),true);
 for(const a of [null,[],1,'text',JSON.parse('{"__proto__":{"done":true}}')])assert.equal(c.estadoValido(a),false);
});
test('áudio: gravação desacelera e duração de reprodução acompanha a velocidade',()=>{
 let duration, rate;
 const c=context('function vozTocar(','function speak(',{VOZ_CONFERIDA:{你好:[0,2]},VOZ_B64:'',window:{},speechSynthesis:{cancel(){}},vozParar(){},vozAudio:{readyState:1,play(){rate=this.playbackRate;return Promise.resolve()}},setTimeout(fn,ms){duration=ms;return 1}});
 assert.equal(c.vozTocar('你好',null,true),true);assert.equal(rate,0.7);assert.ok(duration>2900);
 assert.equal(c.vozTocar('你好',null,false),true);assert.equal(rate,1);assert.equal(duration,2120);
});
test('oito traduções revisadas presentes sem versões antigas',()=>{
 for(const s of ['direito; prerrogativa','alma; espírito; mundo interior','apresentar-se; encenar; apresentação; espetáculo','gabar-se; contar vantagem','artigo acadêmico; trabalho acadêmico; tese','chama; labareda','concretizar; implementar; pôr em prática']) assert.ok(html.includes(s),s);
 assert.ok(!html.includes('brilhante; inteligente; imbecil'));
});
test('fila de revisão não introduz vocabulário de aula ainda não estudada, mas mantém o já agendado',()=>{
 const c=context('function srsPool(','function srsDevidos(',{DATA:{lessons:[{id:'one',palavras:[['nǐ','你','você']]},{id:'two',palavras:[['wǒ','我','eu'],['hǎo','好','bem']]}],words:[]},DAILY:[],S:{done:{one:true},known:{},fav:{},wordStatus:{},srs:{itens:{好:{etapa:1}}}},dificeisAtivas:()=>[]});
 assert.deepEqual(json(c.srsPool().map(x=>x.key)),['你','好']);
});
function syncEnv(cloud,changeAccount=false){
 let writes=[],localWrites=0;
 const ctx={uid:'a',db:{},auth:{currentUser:{uid:'a'}},sincronizando:false,syncPendente:false,doc:(_db,...p)=>p.join('/'),localStorage:{getItem:()=>JSON.stringify({done:{a:true}}),setItem:()=>localWrites++},document:{activeElement:null,getElementById:()=>null},window:{S:{done:{a:true}},mcScopeMatches:()=>true,mcScopedKey:k=>k,mcWriteState:()=>localWrites++}};
 vm.createContext(ctx);let start=html.indexOf('function estadoValido('),end=html.indexOf('function importarBackup(',start);vm.runInContext(html.slice(start,end),ctx);
 ctx.window.estadoValido=ctx.estadoValido;ctx.window.unirEstados=(a,b)=>({...a,...b,done:{...a.done,...b.done}});ctx.window.garantirCamposEstado=x=>x;
 ctx.runTransaction=async(_db,fn)=>fn({get:async()=>{if(changeAccount){ctx.uid='b';ctx.auth.currentUser.uid='b'}return {exists:()=>true,data:()=>({state:cloud})}},set:(ref,v)=>writes.push({ref,v})});
 start=html.indexOf('function syncStatus(');end=html.indexOf('window.fbSync=',start);vm.runInContext(html.slice(start,end),ctx);
 return {ctx,writes,get localWrites(){return localWrites}};
}
test('transação une estado remoto e local na conta capturada',async()=>{
 const e=syncEnv(JSON.stringify({done:{b:true}}));assert.equal(await e.ctx.sincronizarNuvem(),true);assert.equal(e.writes[0].ref,'users/a/chines/data');assert.deepEqual(JSON.parse(e.writes[0].v.state).done,{a:true,b:true});
});
test('estado remoto corrompido não é sobrescrito',async()=>{
 const e=syncEnv('{invalid');assert.equal(await e.ctx.sincronizarNuvem(),false);assert.equal(e.writes.length,0);assert.equal(e.localWrites,0);
});
test('troca de usuário durante leitura cancela a transação e a atualização local',async()=>{
 const e=syncEnv(JSON.stringify({done:{b:true}}),true);assert.equal(await e.ctx.sincronizarNuvem(),false);assert.equal(e.writes.length,0);assert.equal(e.localWrites,0);
});
test('falha de nuvem distingue progresso local realmente gravado de progresso apenas em memória',async()=>{
 const exact=syncEnv('{invalid}');assert.equal(await exact.ctx.sincronizarNuvem(),false);assert.match(exact.ctx.window.__mcSyncStatus,/local continua preservado/);assert.equal(exact.localWrites,0);
 const pending=syncEnv('{invalid}');pending.ctx.window.S.done.pending=true;assert.equal(await pending.ctx.sincronizarNuvem(),false);assert.match(pending.ctx.window.__mcSyncStatus,/gravação local não confirmadas/);assert.equal(pending.localWrites,0);
});
test('reconexão reúne alterações locais e de outro aparelho sem apagar o histórico',async()=>{
 const e=syncEnv(JSON.stringify({done:{remoteOnly:true}}));e.ctx.window.S.done.offlineOnly=true;const tx=e.ctx.runTransaction;e.ctx.runTransaction=async()=>{throw Error('offline')};
 assert.equal(await e.ctx.sincronizarNuvem(),false);assert.equal(e.writes.length,0);assert.equal(e.ctx.window.S.done.offlineOnly,true);
 e.ctx.runTransaction=tx;assert.equal(await e.ctx.sincronizarNuvem(),true);assert.deepEqual(JSON.parse(e.writes[0].v.state).done,{a:true,offlineOnly:true,remoteOnly:true});
});
