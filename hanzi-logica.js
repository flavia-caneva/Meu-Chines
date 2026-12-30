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
let selected=null,index=0,answer=null,scope='';
const key=()=>typeof root.mcScopedKey==='function'?root.mcScopedKey('meuChinesHanziLogica'):'meuChinesHanziLogica:guest';
const day=()=>typeof root.hojeStr==='function'?root.hojeStr():new Date().toLocaleDateString('sv-SE');
function state(){try{const h=JSON.parse(root.localStorage.getItem(key())||'{}');return h&&typeof h==='object'&&!Array.isArray(h)?h:{}}catch(_){return {}}}
function due(h,q){return !h[q[0]]||h[q[0]].next<=day()}
function sync(){if(scope!==key()){scope=key();selected=null;answer=null;index=0}}
function choose(){sync();const h=state();const order=questions.map((q,i)=>({i,h:h[q[0]],due:due(h,q)})).sort((a,b)=>Number(b.due)-Number(a.due)||Number(!!a.h?.ok)-Number(!!b.h?.ok)||String(a.h?.last||'').localeCompare(String(b.h?.last||''))||a.i-b.i);return order.find(x=>x.i!==selected)?.i??order[0].i}
function next(){selected=choose();answer=null}
function start(){sync();next();root.mapaModoIr('logica-quiz')}
function record(i){sync();if(selected===null||answer!==null||!questions[selected]||!Number.isInteger(i)||i<0||i>=questions[selected][2].length)return;const q=questions[selected];answer=i;const h=state(),ok=i===q[3],d=new Date();d.setDate(d.getDate()+(ok?3:1));h[q[0]]={ok,last:day(),next:typeof root.hojeStr==='function'?root.hojeStr(d):d.toLocaleDateString('sv-SE')};try{root.localStorage.setItem(key(),JSON.stringify(h))}catch(_){}root.render()}
function btn(label,call){return '<button class="ghost" type="button" onclick="'+call+'">'+E(label)+'</button>'}
function word(w){return '<button type="button" class="ghost" data-zh="'+E(w)+'" onclick="mcSearchWords(this.dataset.zh)">'+E(w)+'</button>'}
function item(w){return '<div style="flex:1;min-width:95px"><div class="hanzi" style="font-size:29px">'+E(w[0])+'</div><div class="pinyin">'+E(w[1])+'</div><div>'+E(w[2])+'</div>'+word(w[0])+'</div>'}
function fold(label,body){return '<details class="card curso-group"><summary>'+E(label)+'</summary><div class="mc-nested">'+body+'</div></details>'}
function home(){return '<div class="card mc-pagehead"><h2>Hanzi — Estrutura e Lógica</h2><p class="mu">Veja as peças, compare posições e aprenda a formar palavras. A estrutura indica pistas, nunca garante significado ou pronúncia.</p>'+btn('Praticar agora','HanziLogic.start()')+'</div>'+
 fold('Radicais e pecinhas','<p>Radical (部首) é uma forma de classificação; outras peças podem contribuir para sentido, som ou apenas forma gráfica.</p>'+btn('Abrir mapa e histórias',"mapaModoIr(\'mapa\')")+btn('Consultar os 214 radicais',"mcOpenRadicals()")+(typeof root.mcDicaLinks==='function'?root.mcDicaLinks(['fixa-pecinhas-forma','fixa-historia-som']):''))+
 fold('Famílias fonéticas','<p>Compare a mesma peça sonora e suas leituras. O som histórico não garante o pinyin atual.</p>'+btn('Abrir famílias fonéticas',"mapaModoIr(\'foneticas\')"))+
 fold('Posição e transformação',positions.map(p=>'<div class="word"><div class="hanzi" style="font-size:29px">'+E(p[0])+'</div><b>'+E(p[1])+'</b><p>'+E(p[4])+'</p><div class="row">'+word(p[2])+word(p[3])+'</div></div>').join(''))+
 fold('Formação de caracteres',formations.map(p=>'<div class="word"><div class="hanzi" style="font-size:29px">'+E(p[0])+'</div><div class="pinyin">'+E(p[1])+'</div><b>'+E(p[2])+'</b><p>'+E(p[3])+'</p></div>').join('')+btn('Montar caracteres',"mapaModoIr(\'quebra\')")+(typeof root.mcDicaLinks==='function'?root.mcDicaLinks(['fixa-ordem-tracos']):''))+
 fold('Ordem e formação de palavras','<p>Uma palavra pode ter mais de um caractere. A ordem pode mudar o significado; inverter nem sempre cria uma palavra válida.</p>'+pairs.map(p=>'<div class="word"><div class="row" style="flex-wrap:wrap">'+item(p[0])+item(p[1])+'</div><p>'+E(p[2])+'</p></div>').join('')+'<p><b>学 — estudar/aprender:</b> observe o início e o final de palavras reais, sem transformar isso em regra universal.</p><div class="row" style="flex-wrap:wrap">'+words.map(item).join('')+'</div>')+
 fold('Desafios de lógica','<p>Pratique posição, formação, ordem e pistas sonoras. As respostas não alteram notas HSK nem atividades já concluídas.</p>'+btn('Desafio de lógica','HanziLogic.start()')+btn('Quebra-cabeça de pecinhas',"mapaModoIr(\'quebra\')"))+
 fold('Como interpretar e fontes','<p><b>Estrutura gráfica:</b> peças visíveis. <b>Pista:</b> relação possível de sentido ou som. <b>Macete:</b> associação para memorizar, não etimologia. <b>Etimologia:</b> exige evidência histórica; não é inferida automaticamente aqui.</p><a href="https://ci.ioe.ac.uk/wp-content/uploads/2021/04/GCSE.OTH_.aqa-gcse-vocabulary-and-grammar-booklet-1.AL_.Frank-Fan.EXM_.GC_.MEP10MEP11.pdf" target="_blank" rel="noopener">UCL – radicais e posições</a> · <a href="https://www.mdbg.net/chinese/dictionary" target="_blank" rel="noopener">MDBG / CC-CEDICT – palavras e leituras</a> · <a href="hanzi-fontes.txt" target="_blank" rel="noopener">Fontes da biblioteca de caracteres</a>');}
function quiz(){sync();if(selected===null)next();const q=questions[selected];return '<div class="card"><h2>Desafio de lógica</h2><p>'+E(q[1])+'</p><div class="row" style="flex-wrap:wrap">'+q[2].map((o,i)=>'<button type="button" '+(answer!==null?'disabled ':'')+'onclick="HanziLogic.record('+i+')">'+E(o)+'</button>').join('')+'</div>'+(answer===null?'':'<p role="status"><b>'+(answer===q[3]?'Correto!':'Vamos revisar.')+'</b> '+E(q[4])+'</p>'+btn('Próximo','HanziLogic.next();render()'))+'</div>'}
function daily(){const h=state(),n=questions.filter(q=>due(h,q)).length;return '<div class="card"><h3>Hanzi em 1 minuto</h3><p class="mu">'+(n?n+' desafios disponíveis ou a revisar.':'Tudo revisado por hoje. Prática extra opcional.')+'</p>'+btn(n?'Praticar lógica':'Praticar novamente','HanziLogic.start()')+'</div>'}
function related(zh){const p=pairs.find(x=>x[0][0]===zh||x[1][0]===zh);const chars=Array.from(new Set(Array.from(zh).filter(c=>/\p{Script=Han}/u.test(c))));if(!chars.length)return '';return fold('Estrutura e lógica desta palavra',(p?'<div class="row" style="flex-wrap:wrap">'+item(p[0])+item(p[1])+'</div><p>'+E(p[2])+'</p>':'')+'<div class="row" style="flex-wrap:wrap">'+chars.map(c=>'<button type="button" class="ghost" data-zh="'+E(c)+'" onclick="mcOpenExactHanzi(this.dataset.zh)">Ficha de '+E(c)+'</button>').join('')+'</div>'+btn('Ver padrões e desafios',"mapaModoIr(\'logica\')"))}
root.HanziLogic={home,quiz,daily,related,start,next,record,questions,pairs,positions,formations};
})(typeof window==='undefined'?globalThis:window);
