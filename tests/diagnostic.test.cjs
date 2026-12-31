const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const code=html.slice(html.indexOf('var MC_DIAG_VERSION='),html.indexOf('// Conversação guiada',html.indexOf('var MC_DIAG_VERSION=')));
const json=x=>JSON.parse(JSON.stringify(x));
const lvl2={id:'l2',titulo:'Lição 2',palavras:[['a','甲','um'],['b','乙','dois'],['c','丙','três']],frases:[['a','甲乙','um dois'],['b','乙丙','dois três']]};
const course={lessons:()=>[lvl2],meta:{l2:{nivel:2}},questions:l=>[{id:'l2-g',lesson:l.id,skill:'gramatica',type:'choice',prompt:'Qual?',answer:'甲',opts:['乙','甲','丙'],explain:'Modelo 甲',audio:''}]};
function setup(fail=false){
 let writes=0,cloud=0,days=0,day='2026-12-26';
 const ctx=vm.createContext({S:{done:{tons:true},known:{你:true},diagnosticEvents:[{id:'old-version',version:0}],cursoEventos:[]},window:{__curso433:course,scrollTo(){},fbSave(){cloud++}},document:{getElementById:()=>null},render(){},markDay(){days++},speak(){},hojeStr:()=>day,mcStateBlocked:false,mcSwitching:false,mcWriteState(){if(fail)throw Error('storage unavailable');writes++},DATA:{lessons:[{id:'familia',titulo:'Família'}]},esc:String,link434:()=>''});
 vm.runInContext(code,ctx);return {ctx,setDay:d=>day=d,get writes(){return writes},get cloud(){return cloud},get days(){return days}};
}
function session(c,answer=0){c.window.mcDiagStart();const items=json(c.mcDiagRun.items);for(const q of items){if(q.audio){c.window.mcDiagAnswer(0);assert.equal(c.mcDiagRun.questions[c.mcDiagRun.i].id,q.id);c.window.mcDiagPlay()}c.window.mcDiagAnswer(answer)}return items}
test('banco varia por nível, usa quatro habilidades e conserva as perguntas iniciais',()=>{
 const {ctx:c}=setup(),bank=c.mcDiagBank(course),q=c.MC_DIAG_ITEMS;assert.equal(q.length,16);assert.ok(bank.length>16);assert.ok(bank.some(x=>x.level===2&&x.skill==='gramatica'));
 const x=c.mcDiagSelect(c.S,bank,'2026-12-26');assert.equal(x.level,1);assert.equal(x.items.length,12);assert.ok(x.items.every(q=>q.level===1));for(const skill of Object.keys(c.MC_DIAG_SKILLS))assert.equal(x.items.filter(q=>q.skill===skill).length,3);
});
test('evolui com resultados em dias diferentes e não com aulas marcadas ou áudio indisponível',()=>{
 const e=setup(),c=e.ctx;c.S.done.l2=true;let bank=c.mcDiagBank(course);assert.equal(c.mcDiagProfile(c.S,bank,'2026-12-26').level,1);
 const one=session(c);assert.equal(c.mcDiagProfile(c.S,bank,'2026-12-26').level,1);
 e.setDay('2026-12-27');const two=session(c);assert.ok(two.some(q=>!one.some(p=>p.id===q.id)));assert.equal(c.mcDiagProfile(c.S,bank,'2026-12-27').level,2);
 const higher=c.mcDiagSelect(c.S,bank,'2026-12-27');assert.ok(higher.items.some(q=>q.level===2));assert.ok(higher.items.every(q=>q.level<=2));
 const a=setup().ctx;a.window.mcDiagStart();for(const q of json(a.mcDiagRun.items))a.window.mcDiagAnswer(q.audio?-2:0);assert.equal(a.mcDiagProfile(a.S,bank,'2026-12-26').level,1);
});
test('legado v1 preservado e áudio ausente não é contado como erro ou acerto',()=>{
 const {ctx:c}=setup(),a=Object.fromEntries(c.MC_DIAG_ITEMS.map(q=>[q.id,0]));a.g1=1;a.a1=-2;a.a2=-2;a.a3=-1;const r=json(c.mcDiagSummary(a));assert.equal(r.skills.escuta.total,2);assert.equal(r.skills.escuta.score,null);assert.ok(r.missed.includes('perguntas'));assert.ok(!r.missed.includes('saudacoes'));assert.equal(c.mcDiagValid({id:'old',version:1,ts:1,date:'2026-12-26',answers:a}),true);delete a.v1;assert.equal(c.mcDiagValid({id:'old',version:1,ts:1,date:'2026-12-26',answers:a}),false)
});
test('finalização aditiva preserva histórico e dados; snapshots permanecem legíveis',()=>{
 const e=setup(),c=e.ctx;session(c,1);assert.equal(c.mcDiagResult.saved,true);assert.equal(e.writes,1);assert.equal(e.cloud,1);assert.deepEqual(json(c.S.done),{tons:true});assert.deepEqual(json(c.S.known),{你:true});
 assert.equal(c.S.diagnosticEvents.length,2);assert.equal(c.S.diagnosticEvents[0].version,0);const r=c.S.diagnosticEvents[1];assert.equal(r.version,2);assert.equal(r.items.length,12);assert.equal(c.mcDiagValid(r),true);assert.match(c.mcDiagReport(r),/Resultado do diagnóstico/);
 const bad=json(r);bad.items[0].lesson="'bad";assert.equal(c.mcDiagValid(bad),false);
 c.window.mcDiagAnswer(0);assert.equal(e.writes,1)
});
test('falha de armazenamento não fabrica resultado registrado',()=>{const e=setup(true);session(e.ctx);assert.equal(e.ctx.mcDiagResult.saved,false);assert.equal(e.ctx.S.diagnosticEvents.length,1);assert.equal(e.cloud,0)});
test('orientação sugere diagnóstico apenas com prática acumulada, e não repete no mesmo dia',()=>{
 const e=setup(),c=e.ctx;assert.equal(c.mcDiagContext().due,false);
 c.S.cursoEventos=Array.from({length:8},(_,i)=>({kind:'answer',qid:'mock'+i,ok:true,ts:i+1,day:i<4?'2026-12-25':'2026-12-26'}));
 assert.equal(c.mcDiagContext().due,true);session(c);assert.equal(c.mcDiagContext().due,false);assert.equal(c.mcDiagContext().today,true);
});
test('integra lacunas e sugestão no orientador, sem conflitar com revisão pendente',()=>{
 require('../orientador-estudos.js');const M=global.MCOrientador,base={kind:'lesson',title:'Aula',stats:[]},context={today:'2026-12-26',lessons:[{id:'familia',titulo:'Família'}],events:[],wrong:[],remaining:0,completedAll:false,diagnosticCheck:{due:true,today:false,reason:'Novos dados'}};
 assert.equal(M.analyze({},context,base).kind,'diagnostic');
 assert.equal(M.analyze({}, {...context,remaining:3},base).kind,'review');
 assert.notEqual(M.analyze({}, {...context,diagnosticCheck:{due:true,today:true}},base).kind,'diagnostic');
 assert.equal(M.analyze({}, {...context,diagnostic:[{lessonId:'familia',skill:'vocab',date:'2026-12-25'}]},base).kind,'recall');
});
