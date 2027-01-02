/* Orientador pedagógico 4.70. Funções puras: nenhum dado é alterado ao recomendar. */
(function(root){
'use strict';
const arr=x=>Array.isArray(x)?x:[];
const dayOK=x=>typeof x==='string'&&/^20\d{2}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x;
const addDays=(day,n)=>{const d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const skills=['gramatica','vocabulario','leitura','escrita','escuta','conversacao','tons'];
const skillName={vocab:'Vocabulário',vocabulario:'Vocabulário',gramatica:'Gramática',leitura:'Leitura',escuta:'Compreensão auditiva',escrita:'Escrita',conversacao:'Fala',tons:'Tons e pronúncia'};
const normalized=s=>s==='vocabulario'?'vocab':s;
const isHan=x=>typeof x==='string'&&/^[\u3400-\u9fff]{1,24}$/.test(x);
const key=x=>[x.lessonId,x.skill,x.target].join('|');
/* Same strict wire format as private MCP bridge. Structured study evidence, no audio,
   transcript, names, notes, inferred mastery, or invented score. */
function focusRecord(r,ids,today,stored=true){
 const keys=['id','date','items'].concat(stored?['recordedAt']:[]);
 if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).length!==keys.length||!keys.every(k=>Object.hasOwn(r,k)))throw Error('Formato do foco inválido.');
 if(typeof r.id!=='string'||!/^coachchat-[A-Za-z0-9_-]{8,80}$/.test(r.id)||!dayOK(r.date)||r.date>today)throw Error('ID ou data inválidos.');
 if(stored&&(!Number.isSafeInteger(r.recordedAt)||r.recordedAt<0))throw Error('Data de registro inválida.');
 if(!Array.isArray(r.items)||r.items.length<1||r.items.length>12)throw Error('Observações inválidas.');
 const seen=new Set();
 const items=r.items.map(x=>{
  const k=['lessonId','skill','target','result','evidence'];
  if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).length!==k.length||!k.every(y=>Object.hasOwn(x,y))||!ids.includes(x.lessonId)||!skills.includes(x.skill)||!(x.target===''||isHan(x.target))||!['retry','assisted','independent','practice'].includes(x.result)||!['texto','audio','autorelato'].includes(x.evidence))throw Error('Observação inválida.');
  if(x.skill==='tons'&&x.evidence==='texto'&&x.result!=='practice')throw Error('Pronúncia não pode ser avaliada por transcrição.');
  if(seen.has(key(x)))throw Error('Foco duplicado; use o último resultado observado.');seen.add(key(x));
  return {lessonId:x.lessonId,skill:x.skill,target:x.target,result:x.result,evidence:x.evidence};
 });
 return {...{id:r.id,date:r.date,items},...(stored?{recordedAt:r.recordedAt}:{})};
}
const latest=(records,k,time)=>{const m=new Map();arr(records).forEach(e=>{if(!e)return;const x=k(e), old=m.get(x);if(!old||time(e)>time(old)||(time(e)===time(old)&&String(e.id)>String(old.id)))m.set(x,e)});return [...m.values()]};
const validDate=(d,t)=>dayOK(d)&&d<=t;
function focusItems(state,ids,today){
 return arr(state.chatFocusEvents).flatMap(r=>{try{const x=focusRecord(r,ids,today);return x.items.map(i=>({...i,id:x.id,date:x.date,ts:x.recordedAt}))}catch{return []}});
}
function analyze(state,ctx,base){
 const today=ctx.today,ls=arr(ctx.lessons),ids=ls.map(l=>l.id),titles=Object.fromEntries(ls.map(l=>[l.id,l.titulo])),events=arr(ctx.events),candidates=[];
 const qmap=new Map(arr(ctx.wrong).map(q=>[q.id,q]));
 const answers=events.filter(e=>e?.kind==='answer'&&typeof e.qid==='string'&&typeof e.ok==='boolean'&&Number.isFinite(e.ts)&&validDate(e.day,today));
 const last=latest(answers,e=>e.qid,e=>e.ts);
 const assessments=events.filter(e=>e?.kind==='assessment'&&e.day===today&&e.total>0&&['lesson','errors','mixed','weekly'].includes(e.scope));
 const actualToday=answers.filter(e=>e.day===today);
 const observed=events.filter(e=>e?.kind==='coach-practice'&&validDate(e.day,today));
 const coreFilled=new Set(events.filter(e=>e?.kind==='core-recall'&&e.day===today&&e.mode==='initial'&&e.queueFilled===true&&isHan(e.target)).map(e=>e.target));
 const srs=state.srs?.hoje,cardDone=srs?.data===today?Object.entries(srs.feitas||{}).filter(([k,v])=>!coreFilled.has(k)&&(v==='lembrei'||v==='ainda-nao')).length:0;
 const chat=arr(state.chatgptSessoes).filter(e=>e&&ids.includes(e.lessonId)&&validDate(e.date,today)&&Array.isArray(e.skills)&&e.skills.length&&e.skills.every(s=>skills.includes(s))&&e.skills.some(s=>s!=='escrita')&&Number.isInteger(e.total)&&Number.isInteger(e.correct)&&e.total>=0&&e.total>=e.correct&&e.correct>=0&&e.total<=200);
 const focus=focusItems(state,ids,today).filter(e=>e.skill!=='escrita'),focusLatest=latest(focus,key,e=>e.ts);
 const conv=arr(state.conversationEvents).filter(e=>e&&typeof e.scenario==='string'&&validDate(e.date,today)&&Array.isArray(e.ratings)&&e.ratings.length&&e.ratings.every(x=>Number.isInteger(x)&&x>=0&&x<=2)&&Number.isFinite(e.ts));
 const dict=arr(state.ditadoEvents).filter(e=>e&&isHan(String(e.zh||'').replace(/[，。！？、\s]/g,''))&&validDate(e.data,today)&&['errou','acertou'].includes(e.resultado)&&Number.isFinite(e.ts));
 const todaySkills=new Set();
 actualToday.forEach(e=>todaySkills.add(normalized(e.skill)));
 observed.filter(e=>e.day===today).forEach(e=>todaySkills.add(e.skill));
 if(events.some(e=>e.kind==='oral'&&e.value===true&&e.day===today))todaySkills.add('conversacao');
 chat.filter(e=>e.date===today).forEach(e=>e.skills.forEach(s=>todaySkills.add(normalized(s))));
 focus.filter(e=>e.date===today).forEach(e=>todaySkills.add(normalized(e.skill)));
 if(conv.some(e=>e.date===today))todaySkills.add('conversacao');
 if(dict.some(e=>e.data===today))todaySkills.add('escuta');
 // Evidence, not the mere existence of a log: one card, word, or self-report is not a full block.
 const observedToday=observed.filter(e=>e.day===today);
 const reviewBlock=cardDone>=5,exerciseBlock=new Set(actualToday.map(e=>e.qid)).size>=5||assessments.some(e=>e.total>=5);
 const conversationBlock=conv.filter(e=>e.date===today).some(e=>e.ratings.length>=3);
 const dictationBlock=new Set(dict.filter(e=>e.data===today).map(e=>e.zh)).size>=3;
 const shortPracticeBlock=new Set(observedToday.filter(e=>e.target&&(e.result==='practice'||e.skill==='hanzi')).map(e=>e.skill+'|'+e.target)).size>=3||observedToday.filter(e=>e.skill==='tons'&&typeof e.ok==='boolean').length>=5;
 const coreInitial=new Set(events.filter(e=>e?.kind==='core-recall'&&e.mode==='initial'&&e.day===today&&isHan(e.target)&&typeof e.ok==='boolean').map(e=>e.target)).size;
 const coreBlock=!!ctx.core?.done&&coreInitial>0;
 const chatBlock=chat.some(e=>e.date===today&&(e.total>=5||Number.isFinite(e.minutes)&&e.minutes>=10))||focus.filter(e=>e.date===today&&e.result!=='practice').length>=3;
 // Daily evidence remains intact; a resumed cycle only counts evidence acquired after its baseline.
 const evidence={
  review:cardDone,
  exercise:Math.max(new Set(actualToday.map(e=>e.qid)).size,...assessments.map(e=>e.total),0),
  conversation:conv.filter(e=>e.date===today).reduce((n,e)=>n+e.ratings.length,0),
  dictation:new Set(dict.filter(e=>e.data===today).map(e=>e.zh)).size,
  short:new Set(observedToday.filter(e=>e.target&&(e.result==='practice'||e.skill==='hanzi')).map(e=>e.skill+'|'+e.target)).size,
  tones:observedToday.filter(e=>e.skill==='tons'&&typeof e.ok==='boolean').length,
  chat:chat.filter(e=>e.date===today&&(e.total>=5||Number.isFinite(e.minutes)&&e.minutes>=10)).length,
  focus:focus.filter(e=>e.date===today&&e.result!=='practice').length,
  diagnostic:ctx.diagnosticCheck?.today?1:0,
  core:coreBlock?coreInitial:0
 };
 const baseline=ctx.rhythmBaseline||{},delta=k=>Math.max(0,evidence[k]-(Number.isFinite(baseline[k])?baseline[k]:0));
 const resumed=!!ctx.rhythmBaseline,cycleCards=delta('review');
 const blocks=resumed?[cycleCards>=5,delta('exercise')>=5,delta('conversation')>=3,delta('dictation')>=3,delta('short')>=3||delta('tones')>=5,delta('chat')>=1||delta('focus')>=3,delta('diagnostic')>=1,delta('core')>=1].filter(Boolean).length:[reviewBlock,exerciseBlock,conversationBlock,dictationBlock,shortPracticeBlock,chatBlock,!!ctx.diagnosticCheck?.today,coreBlock].filter(Boolean).length;
 const put=x=>candidates.push(x);
 const how={
  vocab:'Tente recuperar o significado de memória e use a palavra em uma frase. Confira só depois.',
  leitura:'Leia sem pinyin ou tradução, explique o sentido e confira o texto. Releia apenas o trecho que faltou.',
  gramatica:'Explique a regra com suas palavras, compare o exemplo e refaça as questões sem consultar.',
  escuta:'Escute sem ler a transcrição. Diga o que entendeu; confira e ouça de novo.',
  conversacao:'Ouça o modelo uma vez, fale sem ler, compare e repita em uma frase própria.',
  tons:'Compare o som e o tom com o modelo. Repita devagar, depois dentro de uma frase.'
 };
 // Specific earlier errors, grouped by actual lesson. Repeated errors => reread first.
 const groups=new Map();
 last.filter(e=>!e.ok&&e.day!==today&&qmap.has(e.qid)&&ids.includes(e.lesson||qmap.get(e.qid).lesson)).forEach(e=>{
  const l=e.lesson||qmap.get(e.qid).lesson,s=normalized(e.skill),k=l+'|'+s;
  if(!skillName[s])return;const g=groups.get(k)||{lessonId:l,skill:s,events:[]};g.events.push(e);groups.set(k,g);
 });
 for(const g of groups.values()){
  const consecutive=g.events.some(e=>{const h=answers.filter(a=>a.qid===e.qid).sort((a,b)=>b.ts-a.ts);return h.length>=2&&!h[0].ok&&!h[1].ok&&h[0].day!==h[1].day});
  put({kind:consecutive?'repair':'errors',priority:88+(consecutive?4:0)+Math.min(4,g.events.length),lessonId:g.lessonId,skill:g.skill,title:(consecutive?'Reler e refazer: ':'Reforçar ')+(consecutive?titles[g.lessonId]:skillName[g.skill]),reason:g.events.length+' questão(ões) pendente(s) da aula '+titles[g.lessonId]+'. '+(consecutive?'Houve erro em mais de um dia; releia antes de repetir.':'Vamos refazer sem consultar.'),how:how[g.skill],source:'Exercícios do app'});
 }
 // Explicit qualitative evidence from ChatGPT. Never derive a phonetic rating from transcripts.
 for(const f of focusLatest){
  const s=normalized(f.skill),target=f.target,lag=f.result==='retry'?1:f.result==='assisted'?2:f.result==='independent'?7:999;
  if(s==='escrita'||f.result==='practice'||addDays(f.date,lag)>today)continue;
  if(observed.some(e=>e.day>=f.date&&e.skill===s&&e.target===target&&addDays(e.day,3)>today))continue;
  if(((s==='gramatica'||s==='vocab'||s==='leitura'||s==='escuta')&&!target&&answers.some(e=>e.lesson===f.lessonId&&e.skill===s&&e.ok&&e.day>f.date)))continue;
  let kind=s==='conversacao'||s==='tons'?'sound':s==='escuta'?'listen':s==='leitura'?'read':'recall';
  if(target&&['vocab','leitura','escuta'].includes(s))kind='target';
  put({kind,lessonId:f.lessonId,skill:s,target,priority:f.result==='retry'?100:f.result==='assisted'?91:47,title:(f.result==='independent'?'Retomar de memória: ':'Praticar '+skillName[s]+': ')+(target||titles[f.lessonId]),reason:(f.evidence==='autorelato'?'Dificuldade relatada por você':'Observação registrada na prática com ChatGPT')+' em '+f.date.split('-').reverse().join('/')+'. '+(f.result==='independent'?'Já conseguiu uma vez; vamos conferir a lembrança após o intervalo.':f.result==='assisted'?'Você precisou de uma pista.':'Este ponto precisa de mais prática.'),how:how[s]||how.vocab,source:'ChatGPT · '+(f.evidence==='autorelato'?'relato pessoal':'observação de prática')});
 }
 // Only single-skill scores permit skill-specific attribution; multi-skill scores guide lesson recall.
 for(const c of latest(chat,e=>e.lessonId+'|'+e.skills.slice().sort().join(','),e=>Date.parse(e.date))){
  if(c.skills.every(s=>s==='escrita')||c.total<3||c.correct/c.total>=0.8||c.date===today||addDays(c.date,30)<today)continue;
  if(assessments.some(e=>e.lesson===c.lessonId)||answers.some(e=>e.lesson===c.lessonId&&e.day>c.date))continue;
  if(focusLatest.some(f=>f.lessonId===c.lessonId&&f.date>=c.date))continue;
  const s=c.skills.length===1?normalized(c.skills[0]):null;
  put({kind:'recall',lessonId:c.lessonId,skill:s||'gramatica',priority:70,title:'Retomar '+titles[c.lessonId],reason:'Na sessão complementar foram '+c.correct+' de '+c.total+' acertos. '+(s?'Treine '+skillName[s].toLowerCase()+' no contexto da aula.':'O resultado é conjunto, sem nota individual de cada habilidade.'),how:s?how[s]:'Recorde as ideias principais, confira a explicação e faça uma questão.',source:'Sessão complementar'});
 }
 for(const c of latest(conv,e=>e.scenario,e=>e.ts)){
  if(c.date===today||!c.ratings.some(r=>r<2))continue;
  put({kind:'conversation',scenario:c.scenario,skill:'conversacao',priority:82,title:'Refazer uma conversa guiada',reason:'Na última prática dessa conversa você precisou de ajuda em '+c.ratings.filter(r=>r<2).length+' resposta(s).',how:how.conversacao,source:'Autoavaliação de conversação'});
 }
 const dueDict=arr(ctx.dueDict).filter(Boolean);
 if(dueDict.length)put({kind:'dictation',skill:'escuta',priority:84,title:'Refazer o ditado',reason:dueDict.length+' frase(s) do ditado estão prontas para revisão, após o intervalo.',how:how.escuta,source:'Resultado do ditado'});
 const tones=observed.filter(e=>e.skill==='tons'&&typeof e.ok==='boolean').sort((a,b)=>b.ts-a.ts).slice(0,8);
 if(tones.length>=4&&tones.filter(e=>!e.ok).length>=3&&!todaySkills.has('tons'))put({kind:'tones',skill:'tons',priority:80,title:'Treinar o ouvido dos tons',reason:'Em '+tones.length+' respostas recentes de escuta, '+tones.filter(e=>!e.ok).length+' precisaram de correção.',how:how.tons,source:'Treino de ouvido'});
 // Diagnose only actual gaps, with the associated lesson and an expiry by later evidence.
 for(const d of arr(ctx.diagnostic)){
  if(!d||!ids.includes(d.lessonId)||!validDate(d.date,today)||d.date===today)continue;
  const later=answers.filter(e=>e.lesson===d.lessonId&&normalized(e.skill)===normalized(d.skill)&&e.ok&&(Number.isFinite(d.ts)?e.ts>d.ts:e.day>d.date));
  if((d.sourceId&&later.some(e=>e.qid===d.sourceId))||new Set(later.map(e=>e.qid)).size>=2)continue;
  put({kind:'recall',lessonId:d.lessonId,skill:normalized(d.skill),priority:76,title:'Retomar '+titles[d.lessonId],reason:'O diagnóstico indicou uma dificuldade neste tema. Confirme com uma prática curta.',how:how[normalized(d.skill)]||how.vocab,source:'Diagnóstico adaptativo'});
 }
 if(ctx.diagnosticCheck?.due&&!ctx.diagnosticCheck.today&&blocks===0)put({kind:'diagnostic',skill:'mista',priority:73,title:'Verificar seu progresso',reason:ctx.diagnosticCheck.reason,how:'Responda a um conjunto curto, sem consultar. O resultado vai atualizar as prioridades de estudo.',source:'Diagnóstico adaptativo'});
 if(ctx.weeklyDue)put({kind:'weekly',skill:'mista',priority:81,title:'Desafio semanal das aulas',reason:'Você praticou em dias diferentes nesta semana e ainda não fez a revisão semanal.',how:'Tente lembrar de aulas antigas sem consultar. Confira as correções para orientar a próxima semana.',source:'Prática acumulada'});
 const h=ctx.hanzi;
 if(h&&h.due>0&&!h.ratedToday)put({kind:'hanzi',skill:'hanzi',priority:81,title:'Hanzi em 1 minuto · revisar',reason:h.due+' caractere(s) chegaram ao intervalo de revisão.',how:'Tente lembrar o som e o significado antes de revelar. Confira na ficha.',source:'Revisão de caracteres'});
 if(h&&h.fresh>0&&!h.ratedToday&&!h.due&&blocks===1)put({kind:'hanzi',skill:'hanzi',priority:46,title:'Hanzi em 1 minuto · um novo caractere',reason:'Mude um pouco a forma de estudar: associe um caractere do seu nível atual ao vocabulário da aula.',how:'Observe as peças, lembre o significado e reconheça o caractere de memória.',source:'Trilha de caracteres'});
 // Targeted gaps are independent: practicing 日 does not resolve 人. The earlier
 // interval checks already suppress the same target; generic tasks still rotate.
 const sorted=candidates.filter(x=>x.target||x.lessonId&&['errors','repair','recall','read','listen'].includes(x.kind)?true:!todaySkills.has(x.skill)).sort((a,b)=>b.priority-a.priority||String(a.lessonId||a.target||'').localeCompare(String(b.lessonId||b.target||'')));
 const recent=assessments.slice().sort((a,b)=>(b.ts||0)-(a.ts||0))[0];
 const feedback=recent&&Number.isInteger(recent.score)&&recent.score>=0&&recent.score<=recent.total?'Última avaliação de hoje: '+recent.score+' de '+recent.total+' acertos.':actualToday.length?'Hoje, '+actualToday.filter(e=>e.ok).length+' de '+actualToday.length+' respostas de exercícios corretas.':'';
 const result=x=>({...base,...x,stats:base.stats,feedback,otherPending:candidates.length,blocks,cardDone,evidence,accuracy:recent&&Number.isInteger(recent.score)&&recent.score>=0&&recent.score<=recent.total?recent.score/recent.total:actualToday.length?actualToday.filter(e=>e.ok).length/actualToday.length:null,after:x.kind==='rest'?'O que ficou pendente continua guardado para outra sessão.':'Ao terminar, volte ao Início: vou recalcular seu próximo passo.'});
 const rest=reason=>result({kind:'rest',title:'Faça uma pausa',reason,how:'Feche o material, tente explicar uma ideia que aprendeu e descanse. Não é necessário revisar tudo hoje.',source:'Ritmo de estudo'});
 // A short block of card retrieval first, but never demand clearing the whole queue.
 if(blocks>=2)return rest('Você já realizou blocos de prática hoje. Espaçar ajuda a retomar com menos repetição seguida.');
 if(sorted.length&&sorted[0].priority>=92)return result(sorted[0]);
 if(ctx.remaining>0&&cycleCards<5&&(resumed||!todaySkills.has('vocab'))&&blocks===0)return result({kind:'review',title:'Revisar palavras de hoje',count:ctx.remaining,reason:ctx.remaining+' cartão(ões) pendente(s). Comece por um bloco de até 5; não precisa zerar a fila.',how:'Tente dizer o significado antes de virar. Confira e deixe o erro voltar no intervalo do app.',source:'Fila de repetição espaçada'});
 if(sorted.length&&sorted[0].priority>=88)return result(sorted[0]);
 if(ctx.core?.remaining?.length&&blocks<2)return result({kind:'core',skill:'vocab',title:ctx.core.persisted?'Continuar vocabulário essencial':'Vocabulário essencial em contexto',reason:ctx.core.remaining.length+' palavra(s) para aprender ou verificar hoje, escolhidas pela frequência e pelo seu ritmo.',how:'Veja o hanzi, o sentido e o pinyin no aprendizado; depois recupere sem consultar e pratique uma frase. As palavras entram na mesma revisão espaçada.',source:'Vocabulário essencial'});
 // Após vocabulário, prefira a aplicação a um hanzi novo aleatório; revisões vencidas mantêm prioridade.
 if(sorted.length&&!(blocks===1&&delta('core')>=1&&!ctx.completedAll&&sorted[0].kind==='hanzi'&&!ctx.hanzi?.due))return result(sorted[0]);
 if(ctx.core?.hold){
  if(ctx.remaining>0&&blocks<2)return result({kind:'review',title:'Consolidar palavras de hoje',count:ctx.remaining,reason:'Hoje não vamos acrescentar vocabulário essencial; priorize as revisões.',how:'Leia o hanzi, tente recuperar o sentido e o som. Confira até cinco cartões, sem obrigação de zerar tudo.',source:'Ritmo adaptativo'});
  if(blocks>0)return rest('Hoje, consolidar ajuda mais que acrescentar palavras. O restante permanece guardado.');
  return result({kind:'finish',title:'Hoje é dia de consolidar',reason:ctx.core.hold==='sunday'?'Domingo sem meta de palavras novas.':'Sem meta de palavras novas enquanto a retenção ou a fila precisarem de atenção.',how:'Se quiser, use uma frase já aprendida em voz alta e retome amanhã.',source:'Ritmo adaptativo'});
 }
 if(blocks===1&&delta('core')>=1&&!ctx.completedAll)return result({kind:'lesson',title:'Aplicar na próxima aula: '+(ctx.nextTitle||'próxima aula'),reason:'Você já praticou vocabulário. Agora aplique a mesma técnica à aula.',how:'Estude um trecho curto, leia o hanzi antes do pinyin e explique de memória. Faça uma prática curta de gramática ou fala.',source:'Trilha do curso'});
 if(blocks===1&&cycleCards>=5&&!ctx.completedAll)return result({kind:'lesson',title:'Continuar: '+(ctx.nextTitle||'próxima aula'),reason:'Você já fez um bloco de revisão. Agora mude de assunto em vez de esgotar os cartões.',how:'Estude um trecho curto, feche o material e tente recuperar a ideia de memória.',source:'Trilha do curso'});
 if(blocks>=1)return rest('Você já praticou. Não vou pedir que repita imediatamente o que acabou de estudar.');
 if(resumed&&base.kind==='rest')return ctx.completedAll?result({kind:'finish',title:'Bom trabalho! Você pode encerrar por hoje.',reason:'Você já praticou e não há uma prioridade nova agora.',how:'Retome amanhã ou escolha uma atividade leve, se quiser.',source:'Ritmo de estudo'}):result({kind:'lesson',title:'Continuar: '+(ctx.nextTitle||'próxima aula'),reason:'Sua pausa terminou. Vamos retomar com um trecho novo, sem repetir a avaliação que já fez.',how:'Estude um trecho curto, feche o material e explique de memória.',source:'Trilha do curso'});
 if(base.kind==='rest')return rest(base.reason);
 if(base.kind==='review'&&cycleCards>=5)return rest('Você já fez um bloco de cartões. As palavras restantes continuam na fila.');
 if(base.kind==='errors')return result({kind:'lesson',title:'Continuar: '+(ctx.nextTitle||'próxima aula'),reason:'Os erros recentes já foram praticados hoje. Mude de assunto ou deixe-os para revisar após o intervalo.',how:'Estude um trecho curto, feche o material e tente explicar sem consultar.',source:'Trilha do curso'});
 return result({...base,source:base.kind==='lesson'?'Trilha do curso':'Revisão acumulada'});
}
// A wall-clock deadline, scoped and stored separately from learning evidence by the UI.
function rhythmState(raw,day){
 if(!raw||raw.day!==day||!raw.baseline||typeof raw.baseline!=='object'||Array.isArray(raw.baseline))return null;
 const keys=['review','exercise','conversation','dictation','short','tones','chat','focus','diagnostic'];
 if(!keys.every(k=>Number.isSafeInteger(raw.baseline[k])&&raw.baseline[k]>=0)||!Number.isSafeInteger(raw.until)||raw.until<0||!Number.isSafeInteger(raw.cycles)||raw.cycles<0||![5,10].includes(raw.minutes))return null;
 return {day,baseline:{...Object.fromEntries(keys.map(k=>[k,raw.baseline[k]])),core:Number.isSafeInteger(raw.baseline.core)&&raw.baseline.core>=0?raw.baseline.core:0},until:raw.until,cycles:raw.cycles,minutes:raw.minutes};
}
function rhythmNext(raw,day,now,model){
 const old=rhythmState(raw,day);
 if(old?.until>now)return {state:old,phase:'pause',remaining:Math.ceil((old.until-now)/1000)};
 if(old?.until){return {state:{...old,until:0,cycles:old.cycles+1},phase:'resume',remaining:0}}
 if(model?.kind==='rest'&&model.evidence){
  const minutes=model.blocks>=2&&(old?.cycles>0||Number.isFinite(model.accuracy)&&model.accuracy<0.6)?10:5;
  return {state:{day,baseline:model.evidence,until:now+minutes*60000,cycles:old?.cycles||0,minutes},phase:'pause',remaining:minutes*60};
 }
 return {state:old,phase:'study',remaining:0};
}
root.MCOrientador={focusRecord,focusItems,analyze,addDays,rhythmState,rhythmNext};
})(typeof globalThis!=='undefined'?globalThis:this);
