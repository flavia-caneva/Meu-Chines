const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
require('../vocabulario-essencial.js');require('../orientador-estudos.js');
const M=global.MCEssencial,O=global.MCOrientador,day='2027-01-02',year='2027-01-01';
const event=(target,date,ok,mode='review',ts=Date.parse(date))=>({kind:'core-recall',id:'event-'+target+'-'+ts+'-'+mode,day:date,target,mode,ok,ts});
const plan=(targets,date=day,ts=3)=>({kind:'core-plan',id:'plan-'+ts,day:date,targets,ts});
test('300 unidades únicas do ranking filtrado, exemplos em contexto e leituras polissêmicas contextualizadas',()=>{
 assert.equal(M.words.length,300);assert.equal(new Set(M.words.map(x=>x.zh)).size,300);
 assert.deepEqual(M.words.slice(0,5).map(x=>[x.zh,x.rank]),[['的',1],['我',2],['你',3],['是',4],['了',5]]);
 assert.ok(M.words.every((w,i)=>w.phrase.includes(w.zh)&&w.pinyin&&w.pt&&w.translation&&w.count>0&&w.hsk>=1&&w.hsk<=3&&(!i||w.rank>M.words[i-1].rank)));
 assert.equal(M.find('还').pinyin,'hái');assert.equal(M.find('长').pinyin,'cháng');assert.equal(M.find('过').pinyin,'guo');
});
test('ritmo inicia com duas palavras, ajusta por resultados/pendências sem acumular meta, domingo leve',()=>{
 let s={known:{的:true},done:{tons:true}},before=JSON.stringify(s);
 assert.equal(M.plan(s,day).quota,2);assert.equal(M.plan(s,day).keys[0],'的');assert.equal(M.knownHint(s,'的'),true);assert.deepEqual(M.progress(s,day),{seen:0,retained:0,total:300});assert.equal(JSON.stringify(s),before);
 const rated=feitas=>({srs:{hoje:{data:day,feitas}}});
 assert.equal(M.plan(rated({a:'lembrei',b:'lembrei',c:'lembrei',d:'lembrei'}),day).quota,4);
 assert.equal(M.plan(rated({a:'lembrei',b:'ainda-nao',c:'lembrei'}),day).quota,1);
 assert.equal(M.plan(rated({a:'ainda-nao',b:'ainda-nao',c:'lembrei'}),day).quota,0);
 assert.equal(M.plan({srs:{itens:Object.fromEntries(Array.from({length:12},(_,i)=>[i,{due:day}]))}},day).hold,'backlog');
 assert.equal(M.plan(s,'2027-01-03').hold,'sunday');
});
test('plano diário estável, sem repetição após acerto ou erro e sem perda na retomada',()=>{
 const s={cursoEventos:[plan(['我','你']),event('我',day,true,'initial',10),plan(['是','了'],day,9),event('你','2027-01-04',true)]};
 assert.deepEqual(M.plan(s,day).remaining,['你']);assert.equal(M.plan(s,day).persisted,true);
 s.cursoEventos.push(event('你',day,false,'initial',20));
 assert.equal(M.plan(s,day).done,true);assert.equal(M.progress(s,day).seen,2);
 assert.ok(!M.plan(s,'2027-01-04').keys.includes('我'));assert.ok(!M.plan(s,'2027-01-04').keys.includes('你'));
});
test('retenção exige sucessos em datas diferentes e não sobrevive a um esquecimento posterior',()=>{
 let s={cursoEventos:[event('我','2026-12-20',true,'initial'),event('我','2026-12-20',true,'review',Date.parse('2026-12-20')+3)]};
 assert.equal(M.progress(s,day).retained,0);
 s.cursoEventos.push(event('我','2026-12-28',true));
 assert.equal(M.progress(s,day).retained,1);
 s.cursoEventos.push(event('我',day,false));
 assert.equal(M.progress(s,day).retained,0);
 assert.equal(M.progress(s,day).seen,1);
});
test('oriente palavras no mesmo fluxo sem substituir revisão, erro grave, pausa ou aulas',()=>{
 const base={kind:'lesson',stats:[]},context={today:day,lessons:[{id:'a',titulo:'A'}],events:[],wrong:[],remaining:0,nextTitle:'A',completedAll:false};
 let state={};assert.equal(O.analyze(state,{...context,core:M.plan(state,day)},base).kind,'core');
 assert.equal(O.analyze(state,{...context,remaining:8,core:M.plan(state,day)},base).kind,'review');
 state={cursoEventos:[plan(['我','你']),event('我',day,true,'initial',10),event('你',day,false,'initial',15)]};
 let c={...context,core:M.plan(state,day),events:state.cursoEventos};
 assert.equal(O.analyze(state,c,base).kind,'lesson');
 assert.equal(O.analyze(state,{...c,hanzi:{fresh:10,due:0,ratedToday:0}},base).kind,'lesson');
 assert.equal(O.analyze(state,{...c,hanzi:{fresh:10,due:2,ratedToday:0}},base).kind,'hanzi');
 state.srs={hoje:{data:day,feitas:Object.fromEntries(['a','b','c','d','e'].map(k=>[k,'lembrei']))}};
 const m=O.analyze(state,c,base);assert.equal(m.blocks,2);assert.equal(m.kind,'rest');
 assert.equal(O.rhythmNext(null,day,Date.parse(day),m).phase,'pause');
});
test('núcleo disponível offline, revisão e prova com hanzi; não acrescenta aba nem escrita avaliada',()=>{
 const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
 assert.match(html,/vocabulario-essencial\.js\?v=470/);
 assert.match(sw,/REQUIRED=new Set\(\[[^\]]*vocabulario-essencial\.js\?v=470/);
 const srs=html.slice(html.indexOf('function vSrs('),html.indexOf('function srsResponder('));
 assert.ok(srs.indexOf('class="hanzi" style="font-size:40px"')<srs.indexOf('srsShow\n'));
 assert.ok(srs.indexOf('tonePinyin(core?')>srs.indexOf('srsShow\n'));
 assert.match(html,/q\.tipoQ===2\?'<span class="hanzi"/);
 assert.match(html,/if\(typeof mcCoreValid==='function'&&mcCoreValid\(\)\)return mcCoreHTML\(\)/);
});
