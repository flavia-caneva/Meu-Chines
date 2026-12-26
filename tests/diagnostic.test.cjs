const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const code=html.slice(html.indexOf('var MC_DIAG_VERSION='),html.indexOf('var paperOldCaderno='));
const json=x=>JSON.parse(JSON.stringify(x));
function setup(fail=false){
 let writes=0,cloud=0,days=0;
 const ctx=vm.createContext({S:{done:{tons:true},known:{你:true},diagnosticEvents:[{id:'old-version',version:0}]},window:{scrollTo(){},fbSave(){cloud++}},document:{getElementById:()=>null},render(){},markDay(){days++},speak(){},hojeStr:()=> '2026-12-26',mcWriteState(){if(fail)throw Error('storage unavailable');writes++}});
 vm.runInContext(code,ctx);return {ctx,get writes(){return writes},get cloud(){return cloud},get days(){return days}};
}
test('diagnóstico contém 16 questões, quatro habilidades com quatro itens e IDs únicos',()=>{
 const {ctx:c}=setup(),q=c.MC_DIAG_ITEMS;assert.equal(q.length,16);assert.equal(new Set(q.map(x=>x.id)).size,16);
 for(const skill of Object.keys(c.MC_DIAG_SKILLS))assert.equal(q.filter(x=>x.skill===skill).length,4);
 for(const x of q){assert.equal(new Set(x.options).size,4);assert.ok(x.why&&x.lesson)}
});
test('erro prioriza aula; escuta sem áudio não conta como erro nem domínio',()=>{
 const {ctx:c}=setup(),a=Object.fromEntries(c.MC_DIAG_ITEMS.map(q=>[q.id,0]));a.g1=1;a.a1=-2;a.a2=-2;a.a3=-1;
 const r=json(c.mcDiagSummary(a));assert.equal(r.unanswered,0);assert.equal(r.skills.gramatica.score,7.5);assert.equal(r.skills.escuta.total,2);assert.equal(r.skills.escuta.score,null);
 assert.ok(r.missed.includes('perguntas'));assert.ok(r.missed.includes('comida'));assert.ok(!r.missed.includes('saudacoes'));
});
test('incompleto ou resposta fora da faixa não gera avaliação válida',()=>{
 const {ctx:c}=setup(),a=Object.fromEntries(c.MC_DIAG_ITEMS.map(q=>[q.id,0]));
 assert.equal(c.mcDiagValid({id:'x',version:1,ts:1,date:'2026-12-26',answers:a}),true);
 delete a.v1;assert.equal(c.mcDiagValid({id:'x',version:1,ts:1,date:'2026-12-26',answers:a}),false);
 a.v1=-2;assert.equal(c.mcDiagSummary(a).unanswered,1);
});
test('finalização aditiva preserva aulas, palavras, versão antiga e só grava uma vez',()=>{
 const e=setup(),c=e.ctx;c.window.mcDiagStart();
 for(const q of c.MC_DIAG_ITEMS){if(q.audio){c.window.mcDiagAnswer(0);assert.equal(c.mcDiagRun.questions[c.mcDiagRun.i].id,q.id);c.window.mcDiagPlay()}c.window.mcDiagAnswer(0)}
 assert.equal(c.mcDiagResult.saved,true);assert.deepEqual(json(c.S.done),{tons:true});assert.deepEqual(json(c.S.known),{你:true});
 assert.equal(c.S.diagnosticEvents.length,2);assert.equal(c.S.diagnosticEvents[0].version,0);
 assert.equal(e.writes,1);assert.equal(e.cloud,1);assert.equal(e.days,1);
 c.window.mcDiagAnswer(0);assert.equal(e.writes,1);
});
test('falha de armazenamento não grava nem envia o resultado e avisa',()=>{
 const e=setup(true),c=e.ctx;c.window.mcDiagStart();
 for(const q of c.MC_DIAG_ITEMS){if(q.audio)c.window.mcDiagPlay();c.window.mcDiagAnswer(0)}
 assert.equal(c.mcDiagResult.saved,false);assert.equal(c.S.diagnosticEvents.length,1);assert.equal(e.cloud,0);
});
test('embaralhamento não altera opções originais ou resposta correta',()=>{
 const {ctx:c}=setup(),orig=[0,1,2,3],out=json(c.mcShuffle(orig,()=>0));assert.deepEqual(orig,[0,1,2,3]);assert.deepEqual(out,[1,2,3,0]);assert.deepEqual(out.sort(),orig);
});

test('relatório com erros encontra aulas pelo catálogo público sem depender de função privada',()=>{
 const {ctx:c}=setup();c.DATA={lessons:[{id:'familia',titulo:'Família'}]};c.esc=String;c.link434=()=>'';const a=Object.fromEntries(c.MC_DIAG_ITEMS.map(q=>[q.id,0]));a.v1=1;
 const h=c.mcDiagReport({answers:a});assert.match(h,/Resultado do diagnóstico/);assert.match(h,/Família/);assert.match(h,/Rever aula/);
});
