/* Hanzi — Estrutura e Lógica. Conteúdo próprio, fontes abaixo; sem inferir etimologias. */
(function(root){
'use strict';
const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const positions=[
 ['人 → 亻','pessoa','你','他','亻 é uma variante usual à esquerda; nem todo caractere com ela significa pessoa literalmente.'],
 ['水 → 氵','água','河','海','氵 costuma ficar à esquerda; sugere um campo semântico ligado à água.'],
 ['手 → 扌','mão','打','提','扌 é uma variante usual à esquerda; pode dar pista de ação manual.'],
 ['心 → 忄','coração','忙','想','忄 aparece à esquerda em 忙; 心 aparece abaixo em 想. Pistas de emoção ou mente, não tradução literal.'],
 ['阜 / 邑 → 阝','colina / lugar','防','郊','Em 防, 阝 à esquerda corresponde a 阜; em 郊, à direita corresponde a 邑. A posição distingue as duas peças nesta forma.'],
 ['刀 → 刂','faca','分','刻','刀 aparece embaixo em 分 e 刂 à direita em 刻; posição e forma variam.']
];
const pairs=[
 [['牛奶','niú nǎi','leite de vaca'],['奶牛','nǎi niú','vaca leiteira'],'Em 牛奶 o tipo de leite é especificado por 牛; em 奶牛 o tipo de vaca é especificado por 奶.'],
 [['火山','huǒ shān','vulcão'],['山火','shān huǒ','incêndio florestal'],'São duas palavras distintas: 火山 designa um vulcão; 山火, fogo na vegetação ou montanha.'],
 [['蜂蜜','fēng mì','mel'],['蜜蜂','mì fēng','abelha (produtora de mel)'],'A inversão muda o referente: produto e animal.'],
];
const formations=[
 ['亻 + 木 → 休','xiū','descansar','Composição gráfica: esquerda e direita. Macete visual: imagine uma pessoa descansando junto a uma árvore. Não é apresentada como prova histórica.'],
 ['木 + 木 → 林','lín','bosque','Composição gráfica: duas árvores lado a lado. Macete: imagine um bosque.'],
 ['木 + 林 → 森','sēn','denso; floresta em 森林','Composição gráfica: 木 acima de 林. O sentido depende também da palavra em que aparece.'],
 ['女 + 马 → 妈','mā','mãe','Pista de sentido: 女; pista de som: 马 (mǎ). A diferença de tom mostra que a leitura não é uma regra.']
];
const words=[['学生','xuésheng','estudante'],['学校','xuéxiào','escola'],['大学','dàxué','universidade'],['同学','tóngxué','colega de classe']];
const questions=[
 ['left-heart','Qual é a variante usual de 心 à esquerda?',['忄','氵','扌'],0,'忄 aparece à esquerda em 忙; 心 aparece abaixo em 想.'],
 ['side-hill','Em qual caractere 阝 está à esquerda e corresponde a 阜?',['郊','防'],1,'防 tem 阜 à esquerda; 郊 tem 邑 à direita.'],
 ['sound-ma','Qual peça fornece pista sonora em 妈?',['女','马'],1,'马 (mǎ) fornece uma pista de som para 妈 (mā), não o significado.'],
 ['forest','Qual caractere tem três 木?',['林','休','森'],2,'森 é escrito com 木 acima e 林 abaixo.'],
 ['milk','Qual significa leite de vaca?',['奶牛','牛奶'],1,'牛奶 é leite de vaca; 奶牛 é vaca leiteira.'],
 ['fire','Qual significa vulcão?',['火山','山火'],0,'火山 é vulcão; 山火 é incêndio florestal.'],
 ['bee','Qual significa abelha?',['蜂蜜','蜜蜂'],1,'蜜蜂 é abelha; 蜂蜜 é mel.'],
 ['not-rule','Uma peça fonética sempre garante a pronúncia moderna?',['Sim','Não'],1,'É pista histórica; a inicial, a final e o tom podem variar.'],
 ['study','Em qual palavra 学 aparece no final?',['学生','学校','大学'],2,'大学 significa universidade. A posição é um padrão útil, não uma tradução automática.']
];
let selected=null,answer=null,scope='',quizDay='',completed=new Set(),saveFailed=false;
const key=()=>typeof root.mcScopedKey==='function'?root.mcScopedKey('meuChinesHanziLogica'):'meuChinesHanziLogica:guest';
const day=()=>typeof root.hojeStr==='function'?root.hojeStr():new Date().toLocaleDateString('sv-SE');
function state(){try{const h=JSON.parse(root.localStorage.getItem(key())||'{}');return h&&typeof h==='object'&&!Array.isArray(h)?h:null}catch(_){return null}}
function due(h,q){const r=h?.[q[0]];return !r||(r.last!==day()&&typeof r.next==='string'&&r.next<=day())}
function sync(){if(scope!==key()||quizDay!==day()){scope=key();quizDay=day();selected=null;answer=null;completed=new Set();saveFailed=false}}
// The original nine questions retain their IDs and review history.
// New questions derive only from existing radical/stroke fields of eligible course characters.
function logicBank(){
 const chars=eligible(),out=questions.slice(),radicals=[...new Set(chars.map(c=>c.rad).filter(r=>typeof r==='string'&&r.length&&r!=='?'))];
 for(const c of chars){
  const seed=c.ch.codePointAt(0),strokes=Number(c.strokes),validStroke=Number.isInteger(strokes)&&strokes>=1&&strokes<=36;
  const useRad=!!c.rad&&radicals.includes(c.rad)&&radicals.length>=3;
  const useStroke=validStroke;
  if(!useRad&&!useStroke)continue;
  const radical=useRad&&(!useStroke||seed%2===0);
  let correct,wrong,prompt,feedback;
  if(radical){
   correct=c.rad;const other=radicals.filter(r=>r!==correct);
   wrong=[other[seed%other.length],other[(seed+1)%other.length]];
   prompt='Qual é o radical de consulta de '+c.ch+'?';
   feedback=c.ch+' tem '+correct+' como radical de consulta na ficha da biblioteca. Radical é classificação, não necessariamente origem ou sentido literal.';
  }else{
   correct=String(strokes);
   const others=[strokes-2,strokes-1,strokes+1,strokes+2].filter(n=>n>=1&&n<=36);
   wrong=others.slice(0,2).map(String);
   prompt='Quantos traços tem '+c.ch+' na forma simplificada mostrada?';
   feedback=c.ch+' tem '+strokes+' traços segundo a ficha da biblioteca.';
  }
  if(wrong.length!==2||new Set([correct,...wrong]).size!==3)continue;
  const at=seed%3,opts=wrong.slice();opts.splice(at,0,correct);
  out.push(['biblioteca-'+(radical?'radical':'tracos')+'-'+c.ch,prompt,opts,at,feedback]);
 }
 return out;
}
function availableLogic(){
 const h=state();
 return logicBank().filter(q=>!completed.has(q[0])&&due(h,q)).sort((a,b)=>{
  const ra=h?.[a[0]],rb=h?.[b[0]];
  // Errors that are due take precedence; then unseen questions; then scheduled successes.
  const rank=r=>!r?1:r.ok?2:0;
  return rank(ra)-rank(rb)||String(ra?.next||'').localeCompare(String(rb?.next||''));
 });
}
function next(){sync();selected=availableLogic()[0]||null;answer=null}
function start(){sync();next();root.mapaModoIr('logica-quiz')}
function record(i){sync();if(!selected||answer!==null||!Number.isInteger(i)||i<0||i>=selected[2].length)return;const q=selected;answer=i;completed.add(q[0]);const h=state(),ok=i===q[3],d=new Date();d.setDate(d.getDate()+(ok?3:1));if(h){h[q[0]]={ok,last:day(),next:typeof root.hojeStr==='function'?root.hojeStr(d):d.toLocaleDateString('sv-SE')};try{root.localStorage.setItem(key(),JSON.stringify(h))}catch(_){saveFailed=true}}else saveFailed=true;root.render()}
function btn(label,call){return '<button class="ghost" type="button" onclick="'+call+'">'+E(label)+'</button>'}
function word(w){return '<button type="button" class="ghost" data-zh="'+E(w)+'" onclick="mcSearchWords(this.dataset.zh)">'+E(w)+'</button>'}
function item(w){return '<div style="flex:1;min-width:95px"><div class="hanzi" style="font-size:29px">'+E(w[0])+'</div><div class="pinyin">'+E(w[1])+'</div><div>'+E(w[2])+'</div>'+word(w[0])+'</div>'}
function fold(label,body){return '<details class="card curso-group"><summary>'+E(label)+'</summary><div class="mc-nested">'+body+'</div></details>'}
function home(){return '<div class="card mc-pagehead"><h2>Hanzi — Estrutura e Lógica</h2><p class="mu">Veja as peças, compare posições e aprenda a formar palavras. A estrutura indica pistas, nunca garante significado ou pronúncia.</p>'+btn('Desafio de lógica','HanziLogic.start()')+'</div>'+
 fold('Radicais e pecinhas','<p>Radical (部首) é uma forma de classificação; outras peças podem contribuir para sentido, som ou apenas forma gráfica.</p>'+btn('Abrir mapa e histórias',"mapaModoIr(\'mapa\')")+btn('Consultar os 214 radicais',"mcOpenRadicals()")+(typeof root.mcDicaLinks==='function'?root.mcDicaLinks(['fixa-pecinhas-forma','fixa-historia-som']):''))+
 fold('Famílias fonéticas','<p>Compare a mesma peça sonora e suas leituras. O som histórico não garante o pinyin atual.</p>'+btn('Abrir famílias fonéticas',"mapaModoIr(\'foneticas\')"))+
 fold('Posição e transformação',positions.map(p=>'<div class="word"><div class="hanzi" style="font-size:29px">'+E(p[0])+'</div><b>'+E(p[1])+'</b><p>'+E(p[4])+'</p><div class="row">'+word(p[2])+word(p[3])+'</div></div>').join(''))+
 fold('Formação de caracteres',formations.map(p=>'<div class="word"><div class="hanzi" style="font-size:29px">'+E(p[0])+'</div><div class="pinyin">'+E(p[1])+'</div><b>'+E(p[2])+'</b><p>'+E(p[3])+'</p></div>').join('')+(typeof root.mcDicaLinks==='function'?root.mcDicaLinks(['fixa-ordem-tracos']):''))+
 fold('Ordem e formação de palavras','<p>Uma palavra pode ter mais de um caractere. A ordem pode mudar o significado; inverter nem sempre cria uma palavra válida.</p>'+pairs.map(p=>'<div class="word"><div class="row" style="flex-wrap:wrap">'+item(p[0])+item(p[1])+'</div><p>'+E(p[2])+'</p></div>').join('')+'<p><b>学 — estudar/aprender:</b> observe o início e o final de palavras reais, sem transformar isso em regra universal.</p><div class="row" style="flex-wrap:wrap">'+words.map(item).join('')+'</div>')+
 fold('Desafios de lógica','<p>Pratique posição, formação, ordem e pistas sonoras. As respostas não alteram notas HSK nem atividades já concluídas.</p>'+btn('Quebra-cabeça de pecinhas',"mapaModoIr(\'quebra\')"))+
 fold('Como interpretar e fontes','<p><b>Estrutura gráfica:</b> peças visíveis. <b>Pista:</b> relação possível de sentido ou som. <b>Macete:</b> associação para memorizar, não etimologia. <b>Etimologia:</b> exige evidência histórica; não é inferida automaticamente aqui.</p><a href="https://ci.ioe.ac.uk/wp-content/uploads/2021/04/GCSE.OTH_.aqa-gcse-vocabulary-and-grammar-booklet-1.AL_.Frank-Fan.EXM_.GC_.MEP10MEP11.pdf" target="_blank" rel="noopener">UCL – radicais e posições</a> · <a href="https://www.mdbg.net/chinese/dictionary" target="_blank" rel="noopener">MDBG / CC-CEDICT – palavras e leituras</a> · <a href="hanzi-fontes.txt" target="_blank" rel="noopener">Fontes da biblioteca de caracteres</a>');}
function quiz(){
 sync();if(!selected)next();
 const q=selected,remaining=availableLogic().length,warning=saveFailed?'<p class="mu" role="status">O histórico local não pôde ser salvo. As respostas desta sessão não serão repetidas.</p>':'';
 if(!q)return '<div class="card"><h2>Desafio de lógica</h2><p role="status"><b>Tudo revisado por hoje!</b></p><p class="mu">Nenhuma pergunta nova ou revisão vencida. As próximas revisões ficam disponíveis na data programada.</p>'+warning+btn('Voltar à Estrutura e Lógica',"mapaModoIr(\'logica\')")+'</div>';
 return '<div class="card"><h2>Desafio de lógica</h2><p class="mu">'+remaining+' '+(remaining===1?'pergunta disponível':'perguntas disponíveis')+' · HSK '+minuteLevel()+'</p><p>'+E(q[1])+'</p><div class="row" style="flex-wrap:wrap">'+q[2].map((o,i)=>'<button type="button" '+(answer!==null?'disabled ':'')+'onclick="HanziLogic.record('+i+')">'+E(o)+'</button>').join('')+'</div>'+(answer===null?'':'<p role="status"><b>'+(answer===q[3]?'Correto!':'Vamos revisar.')+'</b> '+E(q[4])+'</p>'+btn(remaining?'Próximo':'Concluir','HanziLogic.next();render()'))+warning+'</div>'
}

/* Hanzi diário: independente do histórico antigo de desafios de lógica. */
const minuteKey=()=>typeof root.mcScopedKey==='function'?root.mcScopedKey('meuChinesHanziMinuto'):'meuChinesHanziMinuto:guest';
const intervals=[3,7,14,30];
const mnemonics={
 人:'Imagine uma pessoa de pé, com duas pernas apoiadas.',日:'Imagine uma janela emoldurando o sol.',女:'Observe as três linhas cruzadas; desenhe-as lentamente e associe à palavra 女儿.',月:'Imagine o contorno estreito de uma lua com duas linhas internas.',木:'Imagine um tronco com galhos que se abrem para os lados.',水:'Imagine um fluxo central de água e pequenos respingos laterais.',火:'Imagine chamas que se abrem para os lados.',山:'Imagine três picos, com o do meio mais alto.',口:'Imagine uma boca aberta em forma de quadrado.',中:'Imagine uma linha atravessando o centro de uma caixa.',上:'Imagine um pequeno traço acima de uma linha de referência.',下:'Imagine um pequeno traço abaixo de uma linha de referência.',大:'Imagine uma pessoa com os braços abertos para mostrar algo grande.',小:'Imagine um traço central e dois pequenos traços laterais.',休:'Imagine uma pessoa (亻) descansando junto a uma árvore (木).',林:'Imagine duas árvores (木) lado a lado.',森:'Imagine três árvores formando uma floresta.',好:'Associe visualmente 女 e 子; memorize a forma e o uso em 你好.',明:'Associe visualmente 日 e 月 à ideia de claridade.',妈:'Observe 女 à esquerda e 马 à direita; 马 dá uma pista sonora, não garante o tom.',问:'Imagine uma boca (口) dentro de uma porta (门) fazendo uma pergunta.',门:'Imagine o contorno de uma porta.',们:'Observe 亻 e 门; pratique o sufixo em 我们 e 你们.',学:'Observe a parte superior e 子 embaixo; associe à palavra 学生.',家:'Observe a parte superior 宀; associe ao lugar onde mora a família.'
};
let minutePool,minuteWords,minuteIndex;
function pool(){
 const words=root.DATA?.words, index=root.MC_HANZI_INDEX?.chars;
 if(!Array.isArray(words)||!Array.isArray(index))return [];
 if(minutePool&&minuteWords===words&&minuteIndex===index)return minutePool;
 const candidates=new Map();
 for(const w of words){
  const level=Number(w.hsk);
  if(!Number.isInteger(level)||level<1||level>7||!w.zh||!w.pinyin||!w.pt||w.mcDictionaryChar)continue;
  for(const ch of new Set(Array.from(w.zh).filter(c=>/\p{Script=Han}/u.test(c)))){
   let c=candidates.get(ch);
   if(!c||level<c.level){c={level,examples:[]};candidates.set(ch,c)}
   if(level===c.level&&c.examples.length<4&&!c.examples.some(x=>x.zh===w.zh))c.examples.push(w);
  }
 }
 minuteWords=words;minuteIndex=index;
 minutePool=index.filter(r=>candidates.has(r[0])&&r[1]&&r[5]&&(!r[6]||r[6]==='curso'||r[6]==='manual')).map(r=>({...candidates.get(r[0]),ch:r[0],py:r[1],rad:r[2],strokes:r[3],meaning:r[5],source:r[6]||'base preexistente'}));
 return minutePool;
}
function minuteFocus(){
 try{
  const course=root.__curso433,ls=course?.lessons?.()||[],done=root.S?.done||{};
  const nav=(root.S?.cursoEventos||[]).filter(e=>e?.kind==='nav'&&!done[e.lesson]&&ls.some(l=>l.id===e.lesson)).sort((a,b)=>(b.ts||0)-(a.ts||0))[0];
  return ls.find(l=>l.id===nav?.lesson)||ls.find(l=>!done[l.id])||ls[ls.length-1]||null;
 }catch{return null}
}
function minuteLevel(){try{const focus=minuteFocus(),lv=focus&&root.__curso433?.meta?.[focus.id]?.nivel;return Math.min(7,Math.max(1,Number(lv)||Number(root.nivelAtual?.())||1))}catch(_){return 1}}
function readMinute(){
 const raw=root.localStorage.getItem(minuteKey());
 if(raw===null)return {date:'',daily:null,current:null,mode:'new',hist:{}};
 const h=JSON.parse(raw);
 if(!h||typeof h!=='object'||!h.hist||typeof h.hist!=='object'||Array.isArray(h.hist)||Object.entries(h.hist).some(([ch,r])=>!/^\p{Script=Han}$/u.test(ch)||!r||typeof r!=='object'||!['first','last','next'].every(k=>typeof r[k]==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(r[k]))))throw Error('Histórico inválido');
 return h;
}
function saveMinute(h){root.localStorage.setItem(minuteKey(),JSON.stringify(h))}
function dateAfter(n){const d=new Date(day()+'T12:00:00');d.setDate(d.getDate()+n);return typeof root.hojeStr==='function'?root.hojeStr(d):d.toLocaleDateString('sv-SE')}
function eligible(){const lv=minuteLevel();return pool().filter(c=>c.level<=lv)}
function unfamiliar(c){const known=root.S?.known||{};return !c.examples.every(w=>!!known[w.zh])}
function dueEntries(h){
 const today=day();
 return pool().filter(c=>h.hist[c.ch]?.next<=today&&h.hist[c.ch].rated!==today);
}
function chooseMinute(h,kind,exclude){
 const today=day(),lv=minuteLevel(),all=eligible().filter(c=>c.ch!==exclude);
 if(kind==='review')return dueEntries(h).filter(c=>c.ch!==exclude&&(!exclude||h.hist[c.ch].last!==today)).sort((a,b)=>Number(h.hist[b.ch].result==='again')-Number(h.hist[a.ch].result==='again')||h.hist[a.ch].next.localeCompare(h.hist[b.ch].next)||h.hist[a.ch].last.localeCompare(h.hist[b.ch].last)||a.ch.localeCompare(b.ch))[0]||null;
 const focus=minuteFocus(),focusChars=new Set((focus?.palavras||[]).concat(focus?.frases||[]).flatMap(w=>Array.from(w[1]||'')));
 return all.filter(c=>!h.hist[c.ch]).sort((a,b)=>Number(focusChars.has(b.ch))-Number(focusChars.has(a.ch))||Number(unfamiliar(b))-Number(unfamiliar(a))||Number(b.level===lv)-Number(a.level===lv)||a.strokes-b.strokes||a.ch.localeCompare(b.ch))[0]||null;
}
function displayMinute(h,c,mode){
 h.current=c?.ch||null;h.mode=mode;
 if(!c)return;
 const today=day(),old=h.hist[c.ch];
 if(!old)h.hist[c.ch]={first:today,last:today,next:dateAfter(1),stage:0,seen:1,rated:''};
 else if(old.last!==today){old.last=today;old.seen=(old.seen||0)+1}
}
function recommendedMinute(h,exclude){
 const due=chooseMinute(h,'review',exclude);if(due)return {c:due,mode:'review'};
 const fresh=chooseMinute(h,'new',exclude);return {c:fresh,mode:'new'};
}
function ensureMinute(h){
 const today=day(),data=pool();if(!data.length)return null;
 if(h.date!==today){
  const {c,mode}=recommendedMinute(h,null);
  h.date=today;h.daily=c?.ch||null;
  displayMinute(h,c,mode);saveMinute(h);
 }else if(!h.current&&!h.daily){
  const {c,mode}=recommendedMinute(h,null);
  if(c){h.daily=c.ch;displayMinute(h,c,mode);saveMinute(h)}
 }
 return data.find(c=>c.ch===h.current)||null;
}
function minuteStatus(){
 try{const h=readMinute(),today=day();return {due:dueEntries(h).length,fresh:eligible().filter(c=>!h.hist[c.ch]).length,ratedToday:Object.values(h.hist).filter(r=>r.rated===today).length,level:minuteLevel()}}catch{return null}
}
function openRecommended(){try{const h=readMinute();ensureMinute(h);const due=dueEntries(h);if(due.length&&!due.some(c=>c.ch===h.current)){const c=chooseMinute(h,'review',null);if(c){displayMinute(h,c,'review');saveMinute(h);refreshMinute(true)}}}catch{}}
function minuteAction(kind){
 try{
  const h=readMinute();ensureMinute(h);
  if(kind==='daily'){
   const c=pool().find(c=>c.ch===h.daily);if(c)displayMinute(h,c,'daily');
  }else{
   const selected=kind==='next'?recommendedMinute(h,h.current):{c:chooseMinute(h,kind,h.current),mode:kind};
   if(!selected.c)return;
   displayMinute(h,selected.c,selected.mode);
  }
  saveMinute(h);refreshMinute(true);
 }catch(_){refreshMinute(true)}
}
function rateMinute(value,ch){
 if(value!=='again'&&value!=='good')return;
 try{
  const h=readMinute();if(h.date!==day()||h.current!==ch)return;
  const r=h.hist[ch];if(!r||r.rated===day())return;
  if(value==='again'){r.stage=0;r.next=dateAfter(1)}
  else{const stage=Math.min(intervals.length-1,Math.max(0,Number(r.stage)||0));r.next=dateAfter(intervals[stage]);r.stage=Math.min(intervals.length-1,stage+1)}
  r.rated=day();r.result=value;saveMinute(h);if(typeof root.mcCoachHanzi==='function')root.mcCoachHanzi(ch,value);refreshMinute(true);
 }catch(_){refreshMinute(true)}
}
function minuteHistory(h){
 const history=Object.entries(h.hist).sort((a,b)=>b[1].last.localeCompare(a[1].last)||b[1].first.localeCompare(a[1].first));
 return '<details class="mc-nested"><summary>Histórico · '+history.length+' hanzi vistos</summary>'+
 (history.length?history.slice(0,30).map(([ch,r])=>'<div class="word"><b class="hanzi">'+E(ch)+'</b> · primeira visita '+E(r.first)+' · última '+E(r.last)+'<br><span class="mu">Revisão: '+E(r.next)+' · '+E(r.seen)+' dia(s) de contato</span></div>').join('')+(history.length>30?'<p class="mu">Mostrando os 30 registros mais recentes.</p>':''):'<p class="mu">Seu histórico começa aqui.</p>')+'</details>';
}
const minuteBtn=(label,action,disabled=false)=>'<button class="ghost" type="button" '+(disabled?'disabled ':'')+'onclick="HanziLogic.minuteAction(\''+action+'\')">'+E(label)+'</button>';
function minuteHTML(){
 try{
  const h=readMinute(),c=ensureMinute(h),status=minuteStatus()||{due:0,fresh:0,ratedToday:0},due=status.due,unused=status.fresh;
  let body='<p class="mu">HSK de estudo '+minuteLevel()+' · '+due+' revisão(ões) pendente(s)</p>';
  if(c){
   const r=h.hist[c.ch],example=c.examples.find(w=>Array.from(w.zh).length>1)||c.examples[0];
   body+='<p class="mu">'+(h.mode==='review'?'Revisão espaçada':'Caractere novo')+' · vocabulário a partir do HSK '+c.level+'</p>'+
    '<div class="hanzi center" lang="zh-Hans" style="font-size:64px;line-height:1.2">'+E(c.ch)+'</div>'+
    '<p class="center mu">Tente lembrar a leitura e o significado.</p><details class="mc-nested" '+(r.rated===day()?'open':'')+'><summary>Revelar resposta e estudar</summary>'+
    '<div class="pinyin">'+E(c.py)+'</div><p><b>'+E(c.meaning)+'</b></p><p class="mu">'+(c.source==='manual'?'Glosa conferida na biblioteca.':c.source==='curso'?'Glosa do curso.':'Glosa preexistente da biblioteca; sem nova validação individual.')+'</p><p class="mu">'+(c.rad?'Radical de consulta: '+E(c.rad)+' · ':'')+(c.strokes?E(c.strokes)+' traços':'Traços não confirmados')+'</p>'+
    (mnemonics[c.ch]?'<p><b>Macete visual:</b> '+E(mnemonics[c.ch])+' (associação de memória, não etimologia).</p>':'<p><b>Observe a forma:</b> localize o radical na ficha completa, compare as peças e reconheça o caractere de memória.</p>')+
    (example?'<p><b>Em contexto</b></p>'+c.examples.slice(0,3).map(w=>'<div class="word"><b>'+E(w.zh)+'</b> · '+E(w.pinyin)+'<br>'+E(w.pt)+'</div>').join(''):'')+
    '<div class="row"><button class="ghost" type="button" data-zh="'+E(example?.zh||c.ch)+'" onclick="speak(this.dataset.zh)">Ouvir em contexto</button><button class="ghost" type="button" data-zh="'+E(c.ch)+'" onclick="mcOpenExactHanzi(this.dataset.zh)">Ficha completa</button></div>'+
    (r.rated===day()?'<p role="status">Sua lembrança: '+(r.result==='good'?'lembrou':'precisa rever')+' · próxima revisão: '+E(r.next)+'</p>':'<p class="mu">Como foi sua lembrança?</p><div class="row"><button class="s" type="button" data-zh="'+E(c.ch)+'" onclick="HanziLogic.rateMinute(\'again\',this.dataset.zh)">Preciso revisar</button><button type="button" data-zh="'+E(c.ch)+'" onclick="HanziLogic.rateMinute(\'good\',this.dataset.zh)">Lembrei</button></div>')+'</details>';
  }else body+='<p>Nenhum caractere novo ou revisão vencida. Continue a sua aula ou volte amanhã.</p>';
  return '<div class="card" id="mcHanziMinute" data-day="'+E(day())+'"><h3>Hanzi em 1 minuto</h3>'+body+'<div class="row" style="margin:12px 0">'+minuteBtn('Próximo Hanzi','next',!recommendedMinute(h,h.current).c)+'<button class="ghost" type="button" onclick="go(\'inicio\')">Voltar ao estudo de hoje</button></div>'+minuteHistory(h)+'<p class="mu">Histórico neste aparelho e nesta conta. Conteúdo das fichas e vocabulário do curso; macetes não são etimologias. <a href="hanzi-fontes.txt" target="_blank" rel="noopener">Fontes</a></p></div>';

 }catch(_){return '<div class="card" id="mcHanziMinute" data-day="'+E(day())+'"><h3>Hanzi em 1 minuto</h3><p role="status">Não foi possível acessar o histórico local. Seus dados não serão substituídos. Tente novamente mais tarde.</p></div>'}
}
function refreshMinute(force){
 const el=root.document?.getElementById('mcHanziMinute');
 if(el&&(force||el.dataset.day!==day()))el.outerHTML=minuteHTML();
}
if(root.document&&typeof root.setInterval==='function'){
 root.setInterval(()=>refreshMinute(false),30000);
 root.document.addEventListener('visibilitychange',()=>{if(!root.document.hidden)refreshMinute(false)});
}

function daily(){return minuteHTML()}
function related(zh){const p=pairs.find(x=>x[0][0]===zh||x[1][0]===zh);const chars=Array.from(new Set(Array.from(zh).filter(c=>/\p{Script=Han}/u.test(c))));if(!chars.length)return '';return fold('Estrutura e lógica desta palavra',(p?'<div class="row" style="flex-wrap:wrap">'+item(p[0])+item(p[1])+'</div><p>'+E(p[2])+'</p>':'')+'<div class="row" style="flex-wrap:wrap">'+chars.map(c=>'<button type="button" class="ghost" data-zh="'+E(c)+'" onclick="mcOpenExactHanzi(this.dataset.zh)">Ficha de '+E(c)+'</button>').join('')+'</div>'+btn('Ver padrões e desafios',"mapaModoIr(\'logica\')"))}
root.HanziLogic={home,quiz,daily,minuteStatus,openRecommended,minuteAction,rateMinute,related,start,next,record,questions,pairs,positions,formations};
})(typeof window==='undefined'?globalThis:window);
