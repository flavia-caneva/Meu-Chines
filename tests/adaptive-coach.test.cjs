const {test}=require('node:test'),assert=require('node:assert/strict');
require('../orientador-estudos.js');const M=global.MCOrientador;
const today='2026-12-31',yesterday='2026-12-30',older='2026-12-29';
const base={kind:'lesson',title:'Continuar aula',stats:[]},ls=[{id:'saudacoes',titulo:'Saudações'},{id:'perguntas',titulo:'Perguntas'}];
const context=(x={})=>({today,lessons:ls,events:[],wrong:[],remaining:0,nextTitle:'Perguntas',completedAll:false,...x});
const answer=(day,ok,ts,qid='q1')=>({id:'a'+ts,kind:'answer',day,ok,ts,qid,lesson:'perguntas',skill:'gramatica'});
const record=(items,date=yesterday)=>({id:'coachchat-session123',date,items,recordedAt:100});
const item={lessonId:'saudacoes',skill:'tons',target:'人',result:'retry',evidence:'autorelato'};
test('foco real da conversa: primeiro corrigir o alvo, sem criar nota de fala',()=>{
 const state={chatFocusEvents:[record([item])]},before=JSON.stringify(state);
 const model=M.analyze(state,context({remaining:8}),base);
 assert.equal(model.kind,'sound');assert.equal(model.target,'人');assert.match(model.reason,/relatada/);assert.equal(JSON.stringify(state),before);
 assert.throws(()=>M.focusRecord(record([{...item,evidence:'texto'}]),ls.map(x=>x.id),today));
 assert.throws(()=>M.focusRecord({...record([item]),transcript:'PRIVATE'},ls.map(x=>x.id),today));
});
test('erro repetido em dias distintos leva a reler antes de refazer; acerto encerra o erro',()=>{
 const e=[answer(older,false,1),answer(yesterday,false,2)],wrong=[{id:'q1',lesson:'perguntas',skill:'gramatica'}];
 assert.equal(M.analyze({},context({events:e,wrong}),base).kind,'repair');
 assert.equal(M.analyze({},context({events:[...e,answer(today,true,3)],wrong:[]}),base).kind,'lesson');
});
test('intervalo de foco: não repete hoje, prática não é acerto, revisão posterior',()=>{
 const state={chatFocusEvents:[record([item])]};
 assert.notEqual(M.analyze({chatFocusEvents:[record([item],today)]},context(),base).kind,'sound');
 const events=[{kind:'coach-practice',skill:'tons',target:'人',result:'practice',day:today,ts:120}];
 assert.notEqual(M.analyze(state,context({events}),base).kind,'sound');
 assert.notEqual(M.analyze(state,context({today:'2027-01-01',events}),base).kind,'sound');
 assert.equal(M.analyze(state,context({today:'2027-01-04',events}),base).kind,'sound');
 const practice={...item,result:'practice'};assert.notEqual(M.analyze({chatFocusEvents:[record([practice])]},context(),base).kind,'sound');
});
test('cinco cartões direcionam a outro tipo de estudo; dois blocos propõem pausa sem apagar fila',()=>{
 const feitos=Object.fromEntries(Array.from({length:5},(_,i)=>[i,'lembrei']));
 const state={srs:{hoje:{data:today,feitas:feitos}}};
 assert.equal(M.analyze(state,context({remaining:10}),{...base,kind:'review'}).kind,'lesson');
 assert.equal(M.analyze(state,context({remaining:10,events:Array.from({length:5},(_,i)=>answer(today,true,i+1,'q'+i))}),base).kind,'rest');
});
test('avaliar caligrafia recente adequada não reabre ajuste antigo; resultado agregado nunca inventa lacuna específica',()=>{
 const state={paperChatEvaluations:[{char:'人',date:older,criteria:{forma:0}},{char:'人',date:yesterday,criteria:{forma:2}}],chatgptSessoes:[{date:yesterday,lessonId:'perguntas',skills:['tons','gramatica'],total:6,correct:4}]};
 const m=M.analyze(state,context(),base);assert.equal(m.kind,'recall');assert.match(m.reason,/resultado é conjunto/);
});
test('inclui revisão de hanzi vencida e desafio semanal no orientador sem gerar tarefa manual',()=>{
 assert.equal(M.analyze({},context({hanzi:{due:2,fresh:8,ratedToday:0}}),base).kind,'hanzi');
 assert.equal(M.analyze({},context({weeklyDue:true}),base).kind,'weekly');
 assert.notEqual(M.analyze({},context({hanzi:{due:2,fresh:8,ratedToday:1}}),base).kind,'hanzi');
});
test('praticar outro caractere da mesma habilidade não encerra dificuldade pendente',()=>{
 const state={chatFocusEvents:[record([item])]};
 const event={kind:'coach-practice',skill:'tons',target:'日',result:'practice',day:today,ts:120};
 const model=M.analyze(state,context({events:[event]}),base);
 assert.equal(model.kind,'sound');assert.equal(model.target,'人');assert.equal(model.blocks,0);
});
test('registros muito curtos não são dois blocos completos nem impõem pausa',()=>{
 const state={chatFocusEvents:[record([{...item,skill:'conversacao',result:'practice'}],today)],conversationEvents:[{scenario:'x',date:today,ratings:[2],ts:3}]};
 const m=M.analyze(state,context(),base);assert.equal(m.blocks,0);assert.notEqual(m.kind,'rest');
});
test('respostas repetidas à mesma pergunta não bastam para um bloco de exercícios',()=>{
 const events=Array.from({length:5},(_,i)=>answer(today,true,i+1,'same'));
 const m=M.analyze({},context({events}),base);assert.equal(m.blocks,0);
});
