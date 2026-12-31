/* Orientador pedagógico 4.62. Funções puras: nenhum dado é alterado ao recomendar. */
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
 const srs=state.srs?.hoje,cardDone=srs?.data===today?Object.values(srs.feitas||{}).filter(v=>v==='lembrei'||v==='ainda-nao').length:0;
 const chat=arr(state.chatgptSessoes).filter(e=>e&&ids.includes(e.lessonId)&&validDate(e.date,today)&&Array.isArray(e.skills)&&e.skills.length&&e.skills.every(s=>skills.includes(s))&&Number.isInteger(e.total)&&Number.isInteger(e.correct)&&e.total>=0&&e.total>=e.correct&&e.correct>=0&&e.total<=200);
 const focus=focusItems(state,ids,today),focusLatest=latest(focus,key,e=>e.ts);
 const paper=arr(state.paperWritingEvents).filter(e=>e&&isHan(e.char)&&e.char.length===1&&validDate(e.date,today)&&dayOK(e.due)&&Number.isInteger(e.rating)&&e.rating>=0&&e.rating<=3&&Number.isFinite(e.ts));
 const conv=arr(state.conversationEvents).filter(e=>e&&typeof e.scenario==='string'&&validDate(e.date,today)&&Array.isArray(e.ratings)&&e.ratings.length&&e.ratings.every(x=>Number.isInteger(x)&&x>=0&&x<=2)&&Number.isFinite(e.ts));
 const dict=arr(state.ditadoEvents).filter(e=>e&&isHan(String(e.zh||'').replace(/[，。！？、\s]/g,''))&&validDate(e.data,today)&&['errou','acertou'].includes(e.resultado)&&Number.isFinite(e.ts));
 const todaySkills=new Set();
 actualToday.forEach(e=>todaySkills.add(normalized(e.skill)));
 observed.filter(e=>e.day===today).forEach(e=>todaySkills.add(e.skill));
 if(events.some(e=>e.kind==='oral'&&e.value===true&&e.day===today))todaySkills.add('conversacao');
 chat.filter(e=>e.date===today).forEach(e=>e.skills.forEach(s=>todaySkills.add(normalized(s))));
 focus.filter(e=>e.date===today).forEach(e=>todaySkills.add(normalized(e.skill)));
 if(paper.some(e=>e.date===today))todaySkills.add('escrita');
 if(conv.some(e=>e.date===today))todaySkills.add('conversacao');
 if(dict.some(e=>e.data===today))todaySkills.add('escuta');
 const blocks=(cardDone>=5?1:0)+(assessments.length||actualToday.length>=5?1:0)+(conv.some(e=>e.date===today)?1:0)+(paper.some(e=>e.date===today)?1:0)+(dict.filter(e=>e.data===today).length>=3?1:0)+(observed.some(e=>e.day===today&&(e.result==='practice'||e.skill==='hanzi'))||observed.filter(e=>e.day===today&&e.skill==='tons').length>=5?1:0)+(chat.some(e=>e.date===today)||focus.some(e=>e.date===today)?1:0);
 const put=x=>candidates.push(x);
 const how={
  vocab:'Tente recuperar o significado de memória e use a palavra em uma frase. Confira só depois.',
  leitura:'Leia sem pinyin ou tradução, explique o sentido e confira o texto. Releia apenas o trecho que faltou.',
  gramatica:'Explique a regra com suas palavras, compare o exemplo e refaça as questões sem consultar.',
  escuta:'Escute sem ler a transcrição. Diga o que entendeu; confira e ouça de novo.',
  escrita:'Escreva de memória no papel, compare com o modelo e corrija a forma.',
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
  if(f.result==='practice'||addDays(f.date,lag)>today)continue;
  if(observed.some(e=>e.day>=f.date&&e.skill===s&&e.target===target&&addDays(e.day,3)>today))continue;
  if((s==='escrita'&&target&&paper.some(e=>e.char===target&&e.date>f.date))||((s==='gramatica'||s==='vocab'||s==='leitura'||s==='escuta')&&!target&&answers.some(e=>e.lesson===f.lessonId&&e.skill===s&&e.ok&&e.day>f.date)))continue;
  let kind=s==='escrita'?'writing':s==='conversacao'||s==='tons'?'sound':s==='escuta'?'listen':s==='leitura'?'read':'recall';
  if(target&&['vocab','leitura','escuta'].includes(s))kind='target';
  put({kind,lessonId:f.lessonId,skill:s,target,priority:f.result==='retry'?100:f.result==='assisted'?91:47,title:(f.result==='independent'?'Retomar de memória: ':'Praticar '+skillName[s]+': ')+(target||titles[f.lessonId]),reason:(f.evidence==='autorelato'?'Dificuldade relatada por você':'Observação registrada na prática com ChatGPT')+' em '+f.date.split('-').reverse().join('/')+'. '+(f.result==='independent'?'Já conseguiu uma vez; vamos conferir a lembrança após o intervalo.':f.result==='assisted'?'Você precisou de uma pista.':'Este ponto precisa de mais prática.'),how:how[s]||how.vocab,source:'ChatGPT · '+(f.evidence==='autorelato'?'relato pessoal':'observação de prática')});
 }
 // Only single-skill scores permit skill-specific attribution; multi-skill scores guide lesson recall.
 for(const c of latest(chat,e=>e.lessonId+'|'+e.skills.slice().sort().join(','),e=>Date.parse(e.date))){
  if(c.total<3||c.correct/c.total>=0.8||c.date===today||addDays(c.date,30)<today)continue;
  if(assessments.some(e=>e.lesson===c.lessonId)||answers.some(e=>e.lesson===c.lessonId&&e.day>c.date))continue;
  if(focusLatest.some(f=>f.lessonId===c.lessonId&&f.date>=c.date))continue;
  const s=c.skills.length===1?normalized(c.skills[0]):null;
  put({kind:'recall',lessonId:c.lessonId,skill:s||'gramatica',priority:70,title:'Retomar '+titles[c.lessonId],reason:'Na sessão complementar foram '+c.correct+' de '+c.total+' acertos. '+(s?'Treine '+skillName[s].toLowerCase()+' no contexto da aula.':'O resultado é conjunto, sem nota individual de cada habilidade.'),how:s?how[s]:'Recorde as ideias principais, confira a explicação e faça uma questão.',source:'Sessão complementar'});
 }
 for(const p of latest(paper,e=>e.char,e=>e.ts)){
  if(p.date===today||p.due>today)continue;
  put({kind:'writing',target:p.char,skill:'escrita',priority:p.rating<2?91:67,title:'Revisar a escrita de '+p.char,reason:'A revisão de escrita no papel chegou ao prazo; a última autoavaliação foi '+['não consegui','com ajuda','sozinha','dominei'][p.rating]+'.',how:how.escrita,source:'Autoavaliação de escrita'});
 }
 for(const p of latest(arr(state.paperChatEvaluations).filter(e=>e&&isHan(e.char)&&e.char.length===1&&validDate(e.date,today)&&e.criteria),e=>e.char,e=>Date.parse(e.date))){
  if(!Object.values(p.criteria).some(v=>v===0||v===1))continue;
  if(p.date===today||paper.some(e=>e.char===p.char&&e.date>=p.date))continue;
  put({kind:'writing',target:p.char,skill:'escrita',priority:89,title:'Ajustar a escrita de '+p.char,reason:'Na avaliação técnica da escrita há critérios que precisam de ajuste. A foto não mede sua memória.',how:how.escrita,source:'Avaliação de caligrafia'});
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
  if(!d||!ids.includes(d.lessonId)||!validDate(d.date,today)||d.date===today||answers.some(e=>e.lesson===d.lessonId&&e.day>=d.date))continue;
  put({kind:'recall',lessonId:d.lessonId,skill:normalized(d.skill),priority:76,title:'Retomar '+titles[d.lessonId],reason:'O diagnóstico indicou uma dificuldade neste tema. Confirme com uma prática curta.',how:how[normalized(d.skill)]||how.vocab,source:'Diagnóstico'});
 }
 if(ctx.weeklyDue)put({kind:'weekly',skill:'mista',priority:81,title:'Desafio semanal das aulas',reason:'Você praticou em dias diferentes nesta semana e ainda não fez a revisão semanal.',how:'Tente lembrar de aulas antigas sem consultar. Confira as correções para orientar a próxima semana.',source:'Prática acumulada'});
 const h=ctx.hanzi;
 if(h&&h.due>0&&!h.ratedToday)put({kind:'hanzi',skill:'hanzi',priority:81,title:'Hanzi em 1 minuto · revisar',reason:h.due+' caractere(s) chegaram ao intervalo de revisão.',how:'Tente lembrar o som e o significado antes de revelar; depois escreva no papel e confira.',source:'Revisão de caracteres'});
 if(h&&h.fresh>0&&!h.ratedToday&&!h.due&&blocks===1)put({kind:'hanzi',skill:'hanzi',priority:46,title:'Hanzi em 1 minuto · um novo caractere',reason:'Mude um pouco a forma de estudar: associe um caractere do seu nível atual ao vocabulário da aula.',how:'Observe as peças, lembre o significado e tente escrever de memória.',source:'Trilha de caracteres'});
 const sorted=candidates.filter(x=>!todaySkills.has(x.skill)).sort((a,b)=>b.priority-a.priority||String(a.lessonId||a.target||'').localeCompare(String(b.lessonId||b.target||'')));
 const recent=assessments.slice().sort((a,b)=>(b.ts||0)-(a.ts||0))[0];
 const feedback=recent&&Number.isInteger(recent.score)&&recent.score>=0&&recent.score<=recent.total?'Última avaliação de hoje: '+recent.score+' de '+recent.total+' acertos.':actualToday.length?'Hoje, '+actualToday.filter(e=>e.ok).length+' de '+actualToday.length+' respostas de exercícios corretas.':'';
 const result=x=>({...base,...x,stats:base.stats,feedback,otherPending:candidates.length,blocks,cardDone,after:x.kind==='rest'?'O que ficou pendente continua guardado para outra sessão.':'Ao terminar, volte ao Início: vou recalcular seu próximo passo.'});
 const rest=reason=>result({kind:'rest',title:'Faça uma pausa',reason,how:'Feche o material, tente explicar uma ideia que aprendeu e descanse. Não é necessário revisar tudo hoje.',source:'Ritmo de estudo'});
 // A short block of card retrieval first, but never demand clearing the whole queue.
 if(blocks>=2)return rest('Você já realizou blocos de prática hoje. Espaçar ajuda a retomar com menos repetição seguida.');
 if(sorted.length&&sorted[0].priority>=92)return result(sorted[0]);
 if(ctx.remaining>0&&cardDone<5&&!todaySkills.has('vocab')&&blocks===0)return result({kind:'review',title:'Revisar palavras de hoje',count:ctx.remaining,reason:ctx.remaining+' cartão(ões) pendente(s). Comece por um bloco de até 5; não precisa zerar a fila.',how:'Tente dizer o significado antes de virar. Confira e deixe o erro voltar no intervalo do app.',source:'Fila de repetição espaçada'});
 if(sorted.length)return result(sorted[0]);
 if(blocks===1&&cardDone>=5&&!ctx.completedAll)return result({kind:'lesson',title:'Continuar: '+(ctx.nextTitle||'próxima aula'),reason:'Você já fez um bloco de revisão. Agora mude de assunto em vez de esgotar os cartões.',how:'Estude um trecho curto, feche o material e tente recuperar a ideia de memória.',source:'Trilha do curso'});
 if(blocks>=1||todaySkills.size>0&&actualToday.length>=3)return rest('Você já praticou. Não vou pedir que repita imediatamente o que acabou de estudar.');
 if(base.kind==='rest')return rest(base.reason);
 if(base.kind==='review'&&cardDone>=5)return rest('Você já fez um bloco de cartões. As palavras restantes continuam na fila.');
 if(base.kind==='errors')return result({kind:'lesson',title:'Continuar: '+(ctx.nextTitle||'próxima aula'),reason:'Os erros recentes já foram praticados hoje. Mude de assunto ou deixe-os para revisar após o intervalo.',how:'Estude um trecho curto, feche o material e tente explicar sem consultar.',source:'Trilha do curso'});
 return result({...base,source:base.kind==='lesson'?'Trilha do curso':'Revisão acumulada'});
}
root.MCOrientador={focusRecord,focusItems,analyze,addDays};
})(typeof globalThis!=='undefined'?globalThis:this);
