const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{test}=require('node:test');
const html=fs.readFileSync('index.html','utf8');
const a=html.indexOf('var paperMode=',html.indexOf('/* Escrita no papel:')),b=html.indexOf('// Diagnóstico formativo HSK 1',a);
assert.ok(a>=0&&b>a);
require('../orientador-estudos.js');
const prior={id:'old',char:'人',rating:1,mode:'copia',date:'2026-12-29',due:'2026-12-31',ts:1,technical:{score:6,criteria:{forma:2,proporcao:1,posicao:1,tracos:1,legibilidade:1},observation:'Ajustar espaço'}};
function setup(){
 let day='2026-12-31',saves=0;
 class Clock extends Date{constructor(...args){super(...(args.length?args:[day+'T12:00:00Z']))}static now(){return new Date(day+'T12:00:00Z').getTime()}}
 const c={S:{treino:{},days:[],paperWritingEvents:[JSON.parse(JSON.stringify(prior))]},Date:Clock,window:{},tab:'treino',document:{getElementById(){return null}},treinoCustom:{c:['人','rén','pessoa',''],paperReview:true},TREINO:[[['人','rén','pessoa','']]],treinoAtual:()=>0,treinoIdx:0,esc:String,hojeStr:d=>d?d.toISOString().slice(0,10):day,tonePinyin:String,back434:()=>'',head434:()=>'',vRegErros:()=>'',mcStateBlocked:false,mcSwitching:false,mcWriteState(){saves++},alert(){},render(){},go(){},vTreino:null};
 vm.createContext(c);vm.runInContext(html.slice(a,b),c);return {c,day:v=>day=v,saves:()=>saves};
}
test('prática no papel não apresenta avaliação, notas nem opções de desempenho',()=>{
 const {c}=setup();let out=c.vTreino();assert.match(out,/Concluir prática/);
 assert.doesNotMatch(out,/Como foi sua escrita|Nota técnica|paper-forma|mcPaperRate|Não consegui|Dominei|Consegui sozinha|\/10/);
 c.window.mcPaperMode('memoria');assert.doesNotMatch(c.vTreino(),/Concluir prática/);
 c.window.mcPaperComplete();assert.equal(c.S.paperWritingEvents.length,1);
 c.window.mcPaperReveal();assert.match(c.vTreino(),/Concluir prática/);
});
test('conclusão sem nota mantém registros anteriores, não duplica e reagenda prática',()=>{
 const {c,day,saves}=setup();assert.equal(c.paperRows().due[0].char,'人');
 c.window.mcPaperComplete();const recorded=c.S.paperWritingEvents[1];
 assert.equal(recorded.kind,'practice');assert.equal(recorded.rating,null);assert.equal(recorded.due,'2027-01-03');assert.equal(saves(),1);
 assert.equal(JSON.stringify(c.S.paperWritingEvents[0]),JSON.stringify(prior));
 c.window.mcPaperComplete();assert.equal(saves(),1);assert.equal(c.S.paperWritingEvents.length,2);
 assert.match(c.vTreino(),/Prática concluída/);assert.equal(c.paperRows().due.length,0);
 assert.doesNotMatch(c.paperStats(),/nota técnica|\/10|Consegui sozinha|Dominados/);
 assert.doesNotMatch(c.paperReviewCard(),/autoavaliação|\/10|Consegui/);
 day('2027-01-03');assert.equal(c.paperRows().due[0].char,'人');
});
test('orientador trata conclusão sem nota como prática e sugere revisão apenas no prazo',()=>{
 const {c}=setup();c.window.mcPaperComplete();
 const base={kind:'lesson',title:'Próxima aula',stats:[]},ctx=today=>({today,lessons:[],events:[],wrong:[],remaining:0,completedAll:false});
 const M=global.MCOrientador;
 assert.notEqual(M.analyze(c.S,ctx('2026-12-31'),base).kind,'writing');
 assert.notEqual(M.analyze(c.S,ctx('2027-01-02'),base).kind,'writing');
 const m=M.analyze(c.S,ctx('2027-01-03'),base);
 assert.equal(m.kind,'writing');assert.equal(m.target,'人');assert.match(m.reason,/sem nota/);
});

test('lembretes respeitam a conclusão sem nota e a nova data de revisão',()=>{
 const {c}=setup();c.window.mcPaperComplete();const env={window:{}};vm.createContext(env);
 vm.runInContext(fs.readFileSync('notifications-projection.js','utf8'),env);
 const projection=env.window.mcNotificationProjection;
 assert.equal(projection.build(c.S,'2026-12-31',4).paper,undefined);
 assert.match(projection.build(c.S,'2027-01-03',0).paper,/1 caracteres para revisar/);
});

test('falha local ou troca de conta não grava nem exibe conclusão falsa',()=>{
 const {c}=setup();const before=JSON.stringify(c.S);c.mcWriteState=()=>{throw Error('full')};c.window.mcPaperComplete();assert.equal(JSON.stringify(c.S),before);assert.match(c.vTreino(),/Concluir prática/);c.mcSwitching=true;c.window.mcPaperComplete();assert.equal(JSON.stringify(c.S),before);
});
