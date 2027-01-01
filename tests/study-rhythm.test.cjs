const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
require('../orientador-estudos.js');const M=global.MCOrientador;
const day='2027-01-01',now=Date.parse(day+'T12:00:00Z'),base={kind:'lesson',title:'Próxima aula',stats:[]};
const ctx={today:day,lessons:[{id:'A',titulo:'Aula A'}],events:[],wrong:[],remaining:10,nextTitle:'Aula A',completedAll:false};
const state=n=>({srs:{hoje:{data:day,feitas:Object.fromEntries(Array.from({length:n},(_,i)=>[i,'lembrei']))}}});
const ev=(n,ok=true)=>Array.from({length:n},(_,i)=>({kind:'answer',qid:'q'+i,ok,ts:i+1,day,skill:'gramatica',lesson:'A'}));
test('dois blocos abrem pausa de cinco minutos e retomam no mesmo dia sem alterar progresso',()=>{
 const s=state(5),before=JSON.stringify(s),model=M.analyze(s,{...ctx,events:ev(5)},base);
 assert.equal(model.blocks,2);assert.equal(model.kind,'rest');
 const p=M.rhythmNext(null,day,now,model);assert.equal(p.phase,'pause');assert.equal(p.remaining,300);
 assert.equal(M.rhythmNext(p.state,day,now+60000,null).remaining,240);
 const r=M.rhythmNext(JSON.parse(JSON.stringify(p.state)),day,now+300000,null);
 assert.equal(r.phase,'resume');assert.equal(r.state.until,0);assert.equal(r.state.cycles,1);
 const m=M.analyze(s,{...ctx,events:ev(5),rhythmBaseline:r.state.baseline},base);
 assert.equal(m.kind,'review');assert.equal(m.blocks,0);assert.equal(JSON.stringify(s),before);
});
test('segundo ciclo só conta prática nova e pode recomendar descanso maior',()=>{
 const first=M.analyze(state(5),{...ctx,events:ev(5)},base),p=M.rhythmNext(null,day,now,first);
 const r=M.rhythmNext(p.state,day,p.state.until,null).state;
 const next=M.analyze(state(10),{...ctx,events:ev(10),rhythmBaseline:r.baseline},base);
 assert.equal(next.blocks,2);assert.equal(next.kind,'rest');
 assert.equal(M.rhythmNext(r,day,now+900000,next).remaining,600);
});
test('muitos erros levam à pausa maior; sessão sem evidências não cria pausa',()=>{
 const m=M.analyze(state(5),{...ctx,events:ev(5,false)},base);
 assert.equal(M.rhythmNext(null,day,now,m).remaining,600);
 assert.equal(M.rhythmNext(null,day,now,M.analyze({},ctx,base)).phase,'study');
});
test('pausa concluída não reabre descanso por avaliação anterior; data e dados inválidos são descartados',()=>{
 const m=M.analyze(state(5),{...ctx,remaining:0,events:ev(5)},base),p=M.rhythmNext(null,day,now,m);
 const r=M.rhythmNext(p.state,day,p.state.until,null).state;
 const next=M.analyze(state(5),{...ctx,remaining:0,events:ev(5),rhythmBaseline:r.baseline},{...base,kind:'rest'});
 assert.equal(next.kind,'lesson');assert.equal(M.rhythmState(p.state,'2027-01-02'),null);
 assert.equal(M.rhythmState({...p.state,until:-1},day),null);
});
test('UI usa prazo absoluto, chave por conta, cronômetro acessível e atualização offline',()=>{
 const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
 assert.match(html,/meuChinesRitmo:v1:/);assert.match(html,/Math\.ceil\(\(r\.until-now\)\/1000\)/);
 assert.match(html,/role="timer"/);assert.match(html,/Ativar som do aviso/);
 assert.match(html,/orientador-estudos\.js\?v=468/);assert.match(sw,/orientador-estudos\.js\?v=468/);
});
