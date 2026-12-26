// Run: node --test tests/chat-bridge.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const html=readFileSync(join(__dirname,'..','index.html'),'utf8');
const code=html.slice(html.indexOf('/* ChatGPT bridge:'),html.indexOf('function dailyCard(){'));
const merge=html.slice(html.indexOf('function unirClonar('),html.indexOf('/* ===== 🗑️ Dica apagada'));
function env(){
 const state={done:{tons:true},wordStatus:{你:'learning'},notes:[{body:'PRIVATE_NOTE'}],custom:[{note:'PRIVATE_CUSTOM'}],planDays:['2026-12-21'],known:{},cursoEventos:[],secret:'PRIVATE_TOKEN'};
 let saved=null,cloud=0,approved=true,fail=false;
 const el={value:''},status={textContent:''},history={innerHTML:''};
 const ls=[{id:'tons',titulo:'Tons',palavras:[]},{id:'perguntas',titulo:'Perguntas',palavras:[['ma','吗','partícula']]}];
 const ctx={S:state,lessons:()=>ls,nextLesson:()=>ls[1],lesson:id=>ls.find(x=>x.id===id),metas:{tons:{nivel:1},perguntas:{nivel:1}},DATA:{words:[{zh:'你',pinyin:'nǐ',pt:'você'}]},planHojeStr:()=> '2026-12-25',planMins:()=>15,dayTasks:()=>[['lesson','Aula',5]],taskDone:()=>false,conhecidasNivel:()=>1,palavrasNivel:()=>[1,2],missed:()=>[],esc:s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;'),document:{getElementById:id=>({'mcChatResult':el,'mcChatStatus':status,'mcChatHistory':history}[id])},confirm:()=>approved,localStorage:{setItem:(key,v)=>{if(fail)throw Error('full');assert.equal(key,'meuChines');saved=JSON.parse(v)}},window:{fbSave:()=>cloud++}};
 ctx.mcWriteState=s=>ctx.localStorage.setItem('meuChines',JSON.stringify(s));ctx.mcStateBlocked=false;ctx.mcSwitching=false;vm.createContext(ctx);vm.runInContext(code,ctx);
 return {ctx,state,el,status,history,ls, get saved(){return saved},get cloud(){return cloud},deny(){approved=false},fail(){fail=true}};
}
const result={schema:'meu-chines-chat-result-v1',id:'chat-20261225-test',date:'2026-12-25',lessonId:'perguntas',skills:['gramatica'],correct:4,total:5,minutes:12};
test('contexto mínimo usa próxima aula sem dados pessoais',()=>{const e=env(),x=e.ctx.mcChatContext();assert.equal(x.focus.id,'perguntas');assert.equal(x.course.length,2);assert.equal(x.course[0].completed,true);assert.doesNotMatch(JSON.stringify(x),/PRIVATE_|planDays/);});
test('importação aditiva, confirmação, deduplicação e sincronização',()=>{const e=env();e.el.value=JSON.stringify(result);e.ctx.window.mcChatImport();assert.equal(e.state.chatgptSessoes.length,1);assert.equal(e.saved.done.tons,true);assert.equal(e.saved.planDays.length,1);assert.equal(e.cloud,1);assert.equal(e.state.done.perguntas,undefined);e.el.value=JSON.stringify(result);e.ctx.window.mcChatImport();assert.equal(e.state.chatgptSessoes.length,1);assert.equal(e.cloud,1);e.el.value=JSON.stringify({...result,correct:5});e.ctx.window.mcChatImport();assert.equal(e.state.chatgptSessoes[0].correct,4);});
test('rejeita payload inválido, campos estranhos, nota impossível, data futura e aula inexistente',()=>{const e=env();for(const x of [{...result,done:{}},{...result,correct:6},{...result,date:'2026-02-30'},{...result,date:'2026-12-26'},{...result,lessonId:'unknown'},{...result,skills:['gramatica','gramatica']}])assert.throws(()=>e.ctx.mcChatParse(JSON.stringify(x),['perguntas'],'2026-12-25'));assert.throws(()=>e.ctx.mcChatParse('x'.repeat(4097),['perguntas'],'2026-12-25'));});
test('recusa sem gravar ou sincronizar e falha local não marca sessão',()=>{let e=env();e.deny();e.el.value=JSON.stringify(result);e.ctx.window.mcChatImport();assert.equal(e.cloud,0);assert.equal(e.state.chatgptSessoes,undefined);e=env();e.fail();e.el.value=JSON.stringify(result);e.ctx.window.mcChatImport();assert.equal(e.cloud,0);assert.equal(e.state.chatgptSessoes,undefined);});
test('sessões distintas entram na união existente; conflito não combina pontuações',()=>{const e=env();vm.runInContext(merge,e.ctx);const rec=e.ctx.mcChatParse(JSON.stringify(result),['perguntas'],'2026-12-25');const other={...rec,id:'chat-20261225-other'},conflict={...rec,correct:5,total:6};assert.equal(e.ctx.unirValores([rec],[other],'chatgptSessoes').length,2);assert.equal(e.ctx.unirValores([rec],[rec],'chatgptSessoes').length,1);const merged=e.ctx.unirValores([rec],[conflict],'chatgptSessoes')[0];assert.ok((merged.correct===4&&merged.total===5)||(merged.correct===5&&merged.total===6));});

test('recepção automática de sessões valida, preserva progresso e deduplica',()=>{const e=env();e.ctx.save=()=>true;const {schema,...r}=result;let changed=e.ctx.window.mcChatMergeRemote([JSON.stringify(r)]);assert.equal(changed,true);assert.equal(e.state.chatgptSessoes.length,1);assert.equal(e.state.done.tons,true);assert.equal(e.ctx.window.mcChatMergeRemote([JSON.stringify(r)]),false);assert.equal(e.ctx.window.mcChatMergeRemote([JSON.stringify({...r,id:'chat-invalid123',correct:99})]),false);});
