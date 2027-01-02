const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
function part(a,b,start=0){const i=html.indexOf(a,start),j=html.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return html.slice(i,j)}
const today='2026-12-31',yesterday='2026-12-30';
const ans=(qid,skill,ok,ts,day=yesterday)=>({kind:'answer',id:String(ts),qid,skill,ok,ts,day});
function setup(){
 let events=[],wrong=[],remaining=0,done=false,actions=[];
 const ls=[{id:'A',titulo:'Aula de exemplo'}];
 const c=vm.createContext({window:{cursoTarget:k=>actions.push(k)},esc:s=>String(s).replaceAll('<','&lt;'),button:(s,fn,cls)=>'<button class="'+cls+'" onclick="'+fn+'">'+s+'</button>',S:{done:{},srs:{hoje:{data:today,fila:[],feitas:{}}}},mcScope:'guest',SRS_TETO:10,hojeStr:()=>today,planHojeStr:()=>today,evs:()=>events,missed:()=>wrong,lessons:()=>ls,nextLesson:()=>ls[0],srsDevidos:()=>Array.from({length:remaining}),go:k=>actions.push(k),begin:(k,id,skill)=>actions.push([k,id,skill]),vPalavraDia:()=>'<p>Palavra</p>'});
 vm.runInContext(part('/* 4.61 — Orientação','var mcStudySounds='),c);
 vm.runInContext(part('vInicio=function(){','window.__curso433=',html.indexOf("window.mc434WeeklyCard=")),c);
 return {c,actions,set(e,w,r,d){events=e;wrong=w;remaining=r;c.S.done.A=d;c.S.srs.hoje=null;}};
}
test('sem dados, mostra uma aula e método, sem tarefas manuais ou dados inventados',()=>{
 const {c,actions}=setup(),before=JSON.stringify(c.S),m=c.mcCoachCurrent(),markup=c.vInicio();
 assert.equal(m.kind,'lesson');assert.ok(m.stats.every(s=>s.total===0));
 assert.match(markup,/Meu estudo de hoje/);assert.match(markup,/Aprender a aprender/);assert.match(markup,/Lembre sem olhar/);
 assert.equal((markup.match(/mc-focus-button/g)||[]).length,1);assert.doesNotMatch(markup,/type="checkbox"/);
 assert.match(markup,/Sem dados/);assert.equal(JSON.stringify(c.S),before);
 c.window.mcCoachStart();assert.deepEqual(actions,['lesson']);
});
test('prioriza fila real, depois dificuldade anterior, sem repetir erro de hoje ou já corrigido',()=>{
 const {c,set,actions}=setup();const e=[ans('1','vocab',false,1),ans('2','gramatica',false,2),ans('2','gramatica',true,3),ans('3','escuta',false,4,today)];
 set(e,[{id:'1',skill:'vocab'},{id:'3',skill:'escuta'}],3,false);
 assert.equal(c.mcCoachCurrent().kind,'review');c.window.mcCoachStart();assert.deepEqual(actions,['srs']);
 set(e,[{id:'1',skill:'vocab'},{id:'3',skill:'escuta'}],0,false);
 assert.equal(c.mcCoachCurrent().skill,'vocab');c.window.mcCoachStart();assert.deepEqual(actions.slice(1),['erroscurso',['errors',null,'vocab']]);
 set([...e,ans('1','vocab',true,5,today)],[],0,false);assert.equal(c.mcCoachCurrent().kind,'lesson');
});
test('respeita avaliação concluída e não cria uma nova obrigação; revisão acumulada tem destino real',()=>{
 const {c,set,actions}=setup();
 set([{kind:'assessment',scope:'errors',day:today,total:3}],[],0,false);
 assert.equal(c.mcCoachCurrent().kind,'rest');assert.doesNotMatch(c.vInicio(),/mc-focus-button/);c.window.mcCoachStart();assert.equal(actions.length,0);
 set([],[],0,true);assert.equal(c.mcCoachCurrent().kind,'mixed');c.window.mcCoachStart();assert.deepEqual(actions,['estudos',['mixed',null,undefined]]);
});
test('orientação aparece somente no Início; plano anterior permanece disponível como opcional e cache renova',()=>{
 const studies=part("vEstudos=function(){if(run&&run.src==='estudos'","vInicio=function(){");
 assert.doesNotMatch(studies,/mcCoachGuide|mcStudyFocus|Meu estudo de hoje/);
 assert.doesNotMatch(studies,/daily434\(\)|Plano opcional/);assert.match(studies,/HanziLogic.daily\(\)/);
 assert.doesNotMatch(part('vInicio=function(){','window.__curso433=',html.indexOf('window.mc434WeeklyCard=')),/Palavra do dia|vPalavraDia\(/);
 assert.match(studies,/Desafio semanal das aulas/);
 assert.match(html,/app-version" content="4\.69"/);assert.match(fs.readFileSync('sw.js','utf8'),/const CACHE='meu-chines-v108'/);
});

