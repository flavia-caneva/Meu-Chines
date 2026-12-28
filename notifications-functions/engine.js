'use strict';
const catalog = require('./catalog.json');
const kinds = ['daily','lesson','review','paper','exam','pending','weekly'];
const labels = {review:'revisão',lesson:'aula',listen:'escuta e fala',tones:'tons',paper:'caligrafia',dialogue:'conversação'};
const defaults = {days:[1,2,3,4,5,6,0], zone:'America/Sao_Paulo',quietStart:'22:00',quietEnd:'07:00',weeklyDay:0,times:{daily:'07:00',lesson:'19:30',review:'12:00',paper:'20:00',exam:'09:00',pending:'21:00',weekly:'18:00'},types:{daily:true,lesson:true,review:true,paper:true,exam:true,pending:false,weekly:true}};
const dateRE=/^\d{4}-\d{2}-\d{2}$/;
const timeRE=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
function normalize(p) {
  if(!p || typeof p!=='object') throw Error('Configuração inválida');
  if(typeof p.zone!=='string'||p.zone.length>80)throw Error('Fuso inválido');
  new Intl.DateTimeFormat('en',{timeZone:p.zone}).format();
  if(!Array.isArray(p.days)||p.days.some(d=>!Number.isInteger(d)||d<0||d>6)||!Number.isInteger(p.weeklyDay)||p.weeklyDay<0||p.weeklyDay>6)throw Error('Dias inválidos');
  if(!timeRE.test(p.quietStart)||!timeRE.test(p.quietEnd))throw Error('Silêncio inválido');
  const types={},times={};for(const k of kinds){if(typeof p.types?.[k]!=='boolean'||!timeRE.test(p.times?.[k]))throw Error('Horário inválido');types[k]=p.types[k];times[k]=p.times[k]}
  return {zone:p.zone,days:[...new Set(p.days)],weeklyDay:p.weeklyDay,quietStart:p.quietStart,quietEnd:p.quietEnd,types,times};
}
const arr=x=>Array.isArray(x)?x.filter(x=>x&&typeof x==='object'):[];
const map=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
const latest=(events,test)=>events.filter(test).sort((a,b)=>(Number(b.ts)||0)-(Number(a.ts)||0)||String(b.id).localeCompare(String(a.id)))[0];
const shift=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
function local(now,zone){const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(p=>[p.type,p.value]));const day=parts.year+'-'+parts.month+'-'+parts.day;return {day,time:parts.hour+':'+parts.minute,dow:new Date(day+'T12:00:00Z').getUTCDay()}}
const mins=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
function inQuiet(t,p){const a=mins(p.quietStart),b=mins(p.quietEnd),m=mins(t);return a!==b&&(a<b?m>=a&&m<b:m>=a||m<b)}
function reviewCount(s,day){
 const sr=map(s.srs), h=map(sr.hoje),items=map(sr.itens);
 if(h.data===day&&Array.isArray(h.fila))return new Set(h.fila.filter(k=>typeof k==='string'&&!map(h.feitas)[k]&&(!items[k]?.due||items[k].due<=day))).size;
 const pool=new Set(catalog.daily);
 for(const l of catalog.lessons)for(const k of l.words)if(map(s.done)[l.id]||map(s.known)[k]||['known','learning'].includes(map(s.wordStatus)[k])||items[k])pool.add(k);
 for(const k of [...Object.keys(map(s.fav)),...Object.keys(map(s.known))])if(map(s.fav)[k]||map(s.known)[k])pool.add(k);
 for(const k of Object.keys(map(s.dificeis)))if(!s.dificeis[k]?.aposentada)pool.add(k);
 const pd=map(s.palavraDia);for(const k of [...Object.keys(map(pd.vistas)),...Object.keys(map(pd.conhecidas)),pd.atual])if(typeof k==='string'&&k)pool.add(k);
 return Math.min(10,[...pool].filter(k=>!items[k]?.due||items[k].due<=day).length);
}
function paperCount(s,day){const m=new Map;for(const e of arr(s.paperWritingEvents)){if(typeof e.char!=='string'||!Number.isInteger(e.rating)||e.rating<0||e.rating>3||!Number.isFinite(e.ts)||!dateRE.test(e.due))continue;const old=m.get(e.char);if(!old||e.ts>old.ts||e.ts===old.ts&&String(e.id)>String(old.id))m.set(e.char,e)}
 return [...m.values()].filter(x=>x.due<=day).length+Object.entries(map(s.escrita?.porChar)).filter(([k,e])=>!m.has(k)&&e&&Number(e.ultima)<7&&/^[\u3400-\u9fff]$/.test(k)).length;
}
const grade=p=>p.nota!=null?Number(p.nota):Math.round(p.acertos/p.total*100)/10;
function exams(s,day,dow){
 const next=shift(day,(7-dow)%7); if(next!==day&&next!==shift(day,1))return [];
 const rows=arr(s.provinhas),month=next.slice(0,7),last=shift(next,7).slice(0,7)!==month;
 const id=p=>p.provaId|| (p.tipo==='mensal'?'mensal-'+(p.mes||String(p.data).slice(0,7)):p.tipo==='final'?'final-'+p.nivel:dateRE.test(p.data)?'semanal-'+shift(p.data,(7-new Date(p.data+'T12:00:00Z').getUTCDay())%7):'');
 const eligible=rs=>rs.length<2&&!rs.some(p=>grade(p)>=7);
 const monthly=rows.filter(p=>id(p)==='mensal-'+month),weekly=rows.filter(p=>id(p)==='semanal-'+next);
 const result=[];
 if(last&&eligible(monthly))result.push(monthly.length?'recuperação mensal':'prova mensal');
 else if(eligible(weekly)&&!(last&&monthly.length))result.push(weekly.length?'recuperação semanal':'prova semanal');
 const count=n=>catalog.words[n].filter(k=>map(s.known)[k]).length,threshold=n=>Math.ceil(catalog.words[n].length*.8);
 const passed=n=>Number(map(s.provasFinais)[n]?.nota)>=7;
 for(let n=1;n<=5;n++){
  if(!(n<=3||map(s.hskAbertos)[n]||count(n-1)>=threshold(n-1)&&passed(n-1))||count(n)<threshold(n)||passed(n))continue;
  const rs=rows.filter(p=>p.tipo==='final'&&p.nivel===n);
  if(rs.some(p=>grade(p)>=7))continue;
  if(rs.length%2===0&&rs.length&&dateRE.test(rs.at(-1).data)&&day<shift(rs.at(-1).data,7))continue;
  result.push((rs.length%2?'recuperação final HSK ':'final HSK ')+n);break;
 }
 return result;
}
function build(s,day,dow){
 const ev=arr(s.cursoEventos), done=map(s.done),duration=latest(ev,e=>e.kind==='duration')?.value||15;
 const tasks=['review','lesson','listen',...(duration>=15?['tones','paper']:[]),...(duration===30?['dialogue']:[])];
 const taskDone=k=>!!latest(ev,e=>e.kind==='task'&&e.day===day&&e.key===k)?.value;
 const nav=latest(ev,e=>e.kind==='nav'&&catalog.lessons.some(l=>l.id===e.lesson));
 const lesson=(!done[nav?.lesson]&&catalog.lessons.find(l=>l.id===nav?.lesson))||catalog.lessons.find(l=>!done[l.id]);
 const studied=taskDone('lesson')||!!ev.find(e=>e.day===day&&((e.kind==='nav'&&done[e.lesson])||(e.kind==='assessment'&&e.scope==='lesson')));
 const reviews=reviewCount(s,day),paper=paperCount(s,day);
 const paperToday=arr(s.paperWritingEvents).some(e=>e.date===day);
 const pending=tasks.filter(k=>!taskDone(k)&&!(k==='review'&&!reviews)&&!(k==='lesson'&&(!lesson||studied))&&!(k==='paper'&&paperToday&&!paper));
 const exam=exams(s,day,dow);
 const weekStart=shift(day,-6),days=Array.isArray(s.days)?new Set(s.days.filter(d=>d>=weekStart&&d<=day)).size:0;
 const assessments=ev.filter(e=>e.kind==='assessment'&&e.day>=weekStart&&e.day<=day).length;
 const result={};
 if(pending.length)result.daily='Hoje: '+pending.map(k=>labels[k]).join(', ')+'.';
 if(lesson&&!studied&&pending.includes('lesson'))result.lesson='Continue sua próxima aula: '+lesson.title+'.';
 if(reviews&&!taskDone('review'))result.review=reviews+' itens na fila de revisão espaçada.';
 if(paper||pending.includes('paper'))result.paper=paper?paper+' caracteres para revisar no papel.':'Pratique a caligrafia no caderno.';
 if(exam.length)result.exam='Agenda: '+exam.join(' e ')+' '+(dow===0?'hoje.':'amanhã.');
 if(pending.length)result.pending='Ainda falta: '+pending.map(k=>labels[k]).join(', ')+'.';
 result.weekly='Nos últimos 7 dias: '+days+' dias de estudo e '+assessments+' avaliações das aulas.';
 return result;
}
function due(s,p,now,sent={}){const t=local(now,p.zone);if(!p.days.includes(t.dow)||inQuiet(t.time,p))return null;const content=build(s,t.day,t.dow), selected=kinds.filter(k=>p.types[k]&&content[k]&&(![ 'weekly'].includes(k)||p.weeklyDay===t.dow)&&sent[k]!==t.day&&mins(t.time)-mins(p.times[k])>=0&&mins(t.time)-mins(p.times[k])<5);
 if(!selected.length)return null;
 // Digest covers the same categories in this time slot; never concatenate duplicate pending/daily.
 const display=selected.filter(k=>k!=='pending'||!selected.includes('daily'));
 return {day:t.day,keys:selected,title:'Meu Chinês',body:display.map(k=>content[k]).join(' ').slice(0,400),tag:'mc-'+t.day+'-'+selected.join('-')};
}
module.exports={defaults,kinds,normalize,local,inQuiet,build,due,reviewCount,paperCount,exams};
