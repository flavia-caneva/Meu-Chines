const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function slice(a,b){const x=html.indexOf(a),y=html.indexOf(b,x);assert.ok(x>=0&&y>x);return html.slice(x,y)}
const json=x=>JSON.parse(JSON.stringify(x));
function device(){return new Map()}
function boot(d,scope,online=true){
 if(scope!==undefined)d.set('meuChines:conta:v1',scope);
 const events={},nodes={},reloads=[];
 const c=vm.createContext({localStorage:{getItem:k=>d.has(k)?d.get(k):null,setItem:(k,v)=>d.set(k,v)},navigator:{onLine:online},location:{reload:()=>reloads.push(true)},document:{getElementById:id=>nodes[id]||(nodes[id]={hidden:false,querySelector:()=>({textContent:''})}),querySelector:()=>null},window:{addEventListener:(name,fn)=>events[name]=fn},encodeURIComponent});
 vm.runInContext(slice('function estadoValido(','function importarBackup('),c);
 vm.runInContext(slice('var MC_SCOPE_MARKER=', 'var S=mcReadState();'),c);
 return {c,events,nodes,reloads};
}
test('contas, visitante e versão anterior têm chaves independentes',()=>{
 const d=device();d.set('meuChines',JSON.stringify({legacy:true}));
 let e=boot(d,'guest');assert.deepEqual(json(e.c.mcReadState()),{});e.c.mcWriteState({guest:true});
 e=boot(d,'uid:alice');e.c.mcWriteState({alice:true});
 assert.equal(e.c.mcScopedKey('meuChinesVoz'),'meuChinesVoz:v1:uid:alice');
 e=boot(d,'uid:bob');assert.deepEqual(json(e.c.mcReadState()),{});e.c.mcWriteState({bob:true});
 assert.equal(e.c.mcScopedKey('meu-chines-dicas-audio'),'meu-chines-dicas-audio:v1:uid:bob');
 assert.deepEqual(json(boot(d,'uid:alice').c.mcReadState()),{alice:true});
 assert.deepEqual(json(boot(d,'guest').c.mcReadState()),{guest:true});assert.deepEqual(JSON.parse(d.get('meuChines')),{legacy:true});
});
test('recarrega em vez de reutilizar estado de outra conta; chave da aba original fica fixa',()=>{
 const d=device(),e=boot(d,'uid:alice');
 assert.equal(e.c.mcScopeMatches('alice'),true);assert.equal(e.nodes.app.hidden,true);
 assert.equal(e.c.mcSwitchAccount('bob'),true);assert.equal(e.reloads.length,1);assert.equal(e.c.mcScopeMatches('alice'),false);assert.equal(d.get('meuChines:conta:v1'),'uid:bob');
 e.c.mcWriteState({alicePending:true});
 assert.deepEqual(JSON.parse(d.get('meuChines:v1:uid:alice')),{alicePending:true});assert.equal(d.has('meuChines:v1:uid:bob'),false);
});
test('mudança de conta em outra aba bloqueia a interface e recarrega',()=>{
 const e=boot(device(),'uid:alice');e.events.storage({key:'meuChines:conta:v1',newValue:'uid:bob'});
 assert.equal(e.c.mcSwitching,true);assert.equal(e.nodes.app.hidden,true);assert.equal(e.reloads.length,1);
});
test('estado corrompido não pode ser sobrescrito pelo bootstrap',()=>{
 const d=device();d.set('meuChines:v1:uid:alice','{malformado');
 const e=boot(d,'uid:alice');assert.deepEqual(json(e.c.mcReadState()),{});assert.equal(e.c.mcStateBlocked,true);
 assert.throws(()=>e.c.mcWriteState({}));assert.equal(d.get('meuChines:v1:uid:alice'),'{malformado');
});
test('offline preserva namespace e não exige migração automática',()=>{
 const d=device();d.set('meuChines:v1:uid:alice',JSON.stringify({done:{a:true}}));
 const e=boot(d,'uid:alice',false);assert.deepEqual(json(e.c.mcReadState()),{done:{a:true}});assert.equal(e.nodes.app,undefined);
});
function recovery(approve=true,claim=true){
 const d=device();d.set('meuChines',JSON.stringify({done:{legacy:true}}));
 d.set('meuChinesMapa',JSON.stringify({dia:'2026-12-26',hist:{我:{etapa:2}},montou:2}));
 const e=boot(d,'uid:alice'),c=e.c,copies=[];
 Object.assign(c,{S:{done:{alice:true}},confirm:()=>approve,alert:()=>{},render:()=>{},espelhoVideosGravar:()=>{},recCarregarLocal:()=>{},mapaEstado:()=>({dia:'2026-12-26',hist:{你:{etapa:1}},montou:1}),garantirCamposEstado:x=>x,unirEstados:(a,b)=>({...a,...b,done:{...a.done,...b.done}}),unirValores:(a,b)=>({...a,...b})});
 c.window.__fbUserEmail='alice@example.invalid';
 vm.runInContext(slice('var mcRecoverBusy=false;','function exportarBackup('),c);
 c.mcReadDbRecords=async(name)=>name==='meuChinesVoz'?[['rec-1',{blob:'fake'}]]:name==='meu-chines-dicas-audio'?[['a-1',{id:'a-1',subiu:true,blob:'fake'}]]:[];
 c.mcCopyMissing=async(...args)=>copies.push(args);
 c.mcClaimRecovery=async()=>claim;
 return {d,c,copies};
}
test('recuperação exige consentimento e não modifica o original',async()=>{
 let e=recovery(false);await e.c.window.mcRecoverPrevious('legacy');assert.equal(e.copies.length,0);assert.equal(e.c.S.done.legacy,undefined);
 e=recovery(true);await e.c.window.mcRecoverPrevious('legacy');
 assert.deepEqual(json(e.c.S.done),{alice:true,legacy:true});assert.deepEqual(JSON.parse(e.d.get('meuChines')),{done:{legacy:true}});
 assert.equal(e.copies[0][0],'meu-chines-dicas-audio:v1:uid:alice');assert.equal(e.copies[0][3][0][1].subiu,false);
 assert.equal(e.copies[1][0],'meuChinesVoz:v1:uid:alice');assert.deepEqual(JSON.parse(e.d.get('meuChinesMapa:v1:uid:alice')).hist,{你:{etapa:1},我:{etapa:2}});
});
test('origem reservada a outra conta não é copiada',async()=>{
 const e=recovery(true,false);await e.c.window.mcRecoverPrevious('legacy');assert.equal(e.copies.length,0);assert.equal(e.c.S.done.legacy,undefined);
});
