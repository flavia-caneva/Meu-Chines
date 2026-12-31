const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const start=html.indexOf('/* Rotina adaptativa:');
const end=html.indexOf('function daily434(){',start);
assert.ok(start>0&&end>start);
function setup(events=[],done=[],level=1){
 const state={done:Object.fromEntries(done.map(x=>[x,true])),srs:{hoje:{data:'2026-12-29',fila:['a'],feitas:{}}}};
 const c=vm.createContext({window:{},esc:String,evs:()=>events,missed:()=>events.filter(x=>!x.ok),taskDone:k=>done.includes(k),button:(t,a)=>'<button>'+t+'</button>',recControls:zh=>'<button>Gravar '+zh+'</button>',metas:{a:{nivel:level}},nextLesson:()=>({id:'a'}),S:state,render(){}});
 vm.runInContext(html.slice(start,end),c);return {c,state};
}
test('sugestão usa a resposta mais recente e não inventa dados sem histórico',()=>{
 const a=(qid,skill,ok,ts)=>({kind:'answer',qid,skill,ok,ts,id:String(ts)});
 const {c}=setup([a('1','vocab',false,1),a('1','vocab',true,2),a('2','escuta',false,3),a('3','leitura',true,4)]);
 assert.equal(c.mcStudyWeak(c.evs()).skill,'escuta');
 assert.equal(c.mcStudyWeak([]),null);
 assert.equal(c.mcStudyWeak([a('1','vocab',false,1),a('1','vocab',true,2)]),null);
});
test('fila de hoje não é criada, concluída ou modificada ao escolher prioridade',()=>{
 const {c,state}=setup();const before=JSON.stringify(state);
 assert.equal(c.mcStudyReviewRoute(state,'2026-12-29',2),'srs');
 assert.equal(JSON.stringify(state),before);
 state.srs.hoje.feitas.a=true;
 assert.equal(c.mcStudyReviewRoute(state,'2026-12-29',2),'erroscurso');
 assert.equal(c.mcStudyReviewRoute(state,'2026-12-30',2),'srs');
 assert.equal(c.mcStudyReviewRoute({},'2026-12-29',2),'srs');
});
test('revisão acumulada percorre aulas antigas, intermediárias e recentes, sem questões inéditas ou duplicadas',()=>{
 const {c}=setup(),ls=Array.from({length:9},(_,i)=>({id:'L'+i})),questions=l=>Array.from({length:6},(_,i)=>({id:l.id+'-'+i,lesson:l.id}));
 const result=c.mcStudyMixedQuestions(ls,[{id:'L2-5',lesson:'L2'},{id:'X-0',lesson:'X'},{id:'L2-5',lesson:'L2'}],questions);
 assert.equal(result.length,8);assert.equal(new Set(result.map(q=>q.id)).size,8);
 for(const id of ['L0','L4','L8','L2'])assert.ok(result.some(q=>q.lesson===id));
 assert.ok(!result.some(q=>q.lesson==='X'));assert.equal(c.mcStudyMixedQuestions([],[],questions).length,0);
});
test('leitura traz textos e respostas recolhidas em três dificuldades, sem progresso fictício',()=>{
 const {c,state}=setup([],[],1),before=JSON.stringify(state);
 for(const n of [1,2,3]){c.window.mcStudySelect(n);const h=c.window.mcStudyReading();assert.equal((h.match(/Mostrar pinyin/g)||[]).length,2);assert.equal((h.match(/Conferir resposta/g)||[]).length,2);assert.doesNotMatch(h,/<details open/);assert.match(h,/speak\(this.dataset.zh,true\)/)}
 assert.equal(JSON.stringify(state),before);
});
test('treino dos sons pessoais, áudio e gravação local reaproveitados; painel aberto após redesenho',()=>{
 const {c}=setup();const h=c.mcStudyLab();
 for(const x of ['rén','rì','nǚ','cèsuǒ','jù','xū','zhōng'])assert.ok(h.includes(x));
 assert.match(h,/Gravar/);assert.match(h,/não atribui nota fonética automática/);
 c.window.mcStudySoundToggle(0,false);assert.match(c.mcStudyLab(),/<details class="curso-archive" open>/);
});
test('contrastes têm consulta por hanzi e a orientação fica no Início',()=>{
 const {c}=setup();assert.match(c.window.mcStudyCompare(),/也 \/ 亦/);assert.match(c.window.mcStudyCompare(),/mcSearchWords\(this.dataset.zh\)/);
 assert.match(html,/vEstudos=function\(\)\{if\(run&&run.src==='estudos'&&run.kind!=='lesson'\)return quizHTML\(\);return '<div class="mc-pagehead"><h2>Estudos<\/h2>/);
 assert.match(html,/else if\(kind==='mixed'\)\{q=mcStudyMixedQuestions\(ls.filter/);
 assert.match(html,/else if\(tab==='leitura'\)html=back434/);
});
