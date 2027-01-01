/* Meu Chinês 4.37 — biblioteca complementar, carregada apenas quando aberta. */
(function(){
'use strict';
const ROOT='hanzi-', CACHE='meu-chines-hanzi-v3', PAGE=48;
let base=null, pending=null, parts=new Map(), byChar=new Map(), radMap=new Map(), examples=null;
let mode='chars', query='', level=0, radical=-1, stroke='', page=0, choice=-1, selectedRad=-1, epoch=0, downloading=false, fromSearch=false;
const $=id=>document.getElementById(id), E=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').toLowerCase().replace(/u:|v/g,'ü').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ɡ/g,'g');
const leve=i=>i<3500?1:i<6500?2:3;
const labels=['Todos os caracteres','Nível 1 · 3.500 de uso mais comum','Nível 2 · 3.000 complementares','Nível 3 · 1.605 de usos específicos'];
const fmt=n=>Number(n).toLocaleString('pt-BR');
const file=i=>ROOT+'dados-'+String(i).padStart(2,'0')+'.json';
function get(url){return fetch(url).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()})}
function load(){
 if(base)return Promise.resolve(base);
 if(!pending)pending=(typeof MC_HANZI_INDEX!=='undefined'?Promise.resolve(MC_HANZI_INDEX):get(ROOT+'index.json')).then(v=>{
  if(!v||v.chars.length!==8105||v.radicals.length!==214)throw Error('Dados incompletos');
  base=v;v.chars.forEach((r,i)=>byChar.set(r[0],i));v.radicals.forEach((r,i)=>radMap.set(r[0],i));return v;
 }).finally(()=>pending=null);
 return pending;
}
function chunk(i){const j=Math.floor(i/500);if(!parts.has(j))parts.set(j,get(file(j)).catch(e=>{parts.delete(j);throw e}));return parts.get(j)}
function back(){return '<button class="ghost mc-back" type="button" onclick="go(\'dicionario\')">← Palavras</button>'}
function title(){return back()+'<div class="mc-pagehead"><h2>Biblioteca de caracteres</h2><p class="mu">8.105 caracteres padronizados e 214 radicais. Consulta independente do curso HSK.</p></div>'}
function button(label,fn,active){return '<button type="button" class="'+(active?'':'ghost')+'" onclick="'+fn+'">'+E(label)+'</button>'}
function stop(){if(typeof TRAC!=='undefined'&&TRAC&&TRAC.boxId==='hanziStroke')tracFechar()}
function radMatches(rec,r){
 if(!r)return true;
 let forms=[r[0],...(r[3]||'').split(/[ ,，、/]+/).filter(Boolean)];
 // 阝 tem duas origens: posição não está registrada no índice. Exibir ambos como candidatos.
 return forms.includes(rec[2]);
}
function filtered(){
 let q=query.trim(), nq=norm(q);
 if(mode==='rad')return base.radicals.map((r,i)=>[r,i]).filter(([r])=>!q||r.join(' ').includes(q)||norm(r.join(' ')).includes(nq));
 const out=[];
 base.chars.forEach((r,i)=>{
  if(level&&leve(i)!==level)return;
  if(radical>=0&&!radMatches(r,base.radicals[radical]))return;
  if(stroke&&String(r[3])!==stroke)return;
  if(!q||r[0]===q||r[4].includes(q)||norm(r[1]).includes(nq)||norm(r[5]).includes(nq))out.push([r,i]);
 });
 if(q)out.sort((a,b)=>Number(b[0][0]===q)-Number(a[0][0]===q)||Number(norm(b[0][1]).split(' / ').includes(nq))-Number(norm(a[0][1]).split(' / ').includes(nq))||a[1]-b[1]);
 return out;
}
function controls(){
 return '<div class="card"><div class="curso-tabs mc-segment">'+button('Caracteres','HZ.mode(\'chars\')',mode==='chars')+button('Radicais','HZ.mode(\'rad\')',mode==='rad')+'</div>'+
 '<label for="hzQuery" class="mu">'+(mode==='chars'?'Buscar caractere, pinyin ou tradução disponível':'Buscar radical, pinyin ou sentido')+'</label><input id="hzQuery" type="search" value="'+E(query)+'" placeholder="'+(mode==='chars'?'Ex.: 家, jia, família':'Ex.: 氵, água')+'" oninput="HZ.search(this.value)" style="width:100%;margin:8px 0">'+
 (mode==='chars'?'<label class="mu" for="hzLevel">Grupo da lista oficial (não é nível HSK)</label><select id="hzLevel" onchange="HZ.level(this.value)" style="width:100%;margin:6px 0 10px">'+labels.map((s,i)=>'<option value="'+i+'"'+(level===i?' selected':'')+'>'+E(s)+'</option>').join('')+'</select><label class="mu" for="hzStroke">Quantidade de traços</label><select id="hzStroke" onchange="HZ.stroke(this.value)" style="width:100%;margin:6px 0"><option value="">Todas</option>'+Array.from({length:36},(_,i)=>i+1).map(i=>'<option'+(stroke===String(i)?' selected':'')+'>'+i+'</option>').join('')+'</select>'+(radical>=0?'<div class="row"><span class="mu">Radical: '+E(base.radicals[radical][0])+'</span>'+button('Remover filtro','HZ.clearRad()',false)+'</div>':''):'')+'</div>';
}
function drawList(){
 let el=$('hzResults');if(!el||!base)return;
 let all=filtered(), pages=Math.max(1,Math.ceil(all.length/PAGE));page=Math.min(page,pages-1);
 let rows=all.slice(page*PAGE,(page+1)*PAGE).map(([r,i])=>{
 const label=mode==='rad'?r[2]:r[5]||'Sem definição localizada nas fontes';
 const usage=mode==='chars'&&typeof mcUsageNote==='function'?mcUsageNote(r[0]):null;
 return '<button class="mc-list-link" type="button" onclick="HZ.'+(mode==='rad'?'rad':'open')+'('+i+')"><span class="mc-symbol" style="font-size:27px">'+E(r[0])+'</span><span><b>'+E(r[1])+'</b><small>'+E(label)+(usage?' · '+E(usage.label):'')+((mode!=='rad'&&r[6]&&r[6]!=='manual'&&r[6]!=='curso')?' · referência automática':'')+'</small></span><span class="mc-chevron" aria-hidden="true">›</span></button>';
 }).join('');
 el.innerHTML='<p class="mu">'+fmt(all.length)+' '+(mode==='rad'?'radicais':'caracteres')+' · página '+(page+1)+' de '+pages+'</p>'+(rows?'<div class="card mc-link-list">'+rows+'</div>':'<div class="card"><p>Nenhum resultado. Tente outro termo ou remova os filtros.</p></div>')+(pages>1?'<div class="row" style="justify-content:space-between"><button class="ghost" type="button" '+(page===0?'disabled':'')+' onclick="HZ.page(-1)">← Anterior</button><button class="ghost" type="button" '+(page===pages-1?'disabled':'')+' onclick="HZ.page(1)">Próxima →</button></div>':'');
}
function offline(){
 return '<details class="card"><summary>Consulta offline — opcional</summary><p class="mu">A biblioteca usa a internet na primeira consulta de cada bloco. Você pode guardar os detalhes por grupo, sem baixar animações nem alterar os estudos. Os arquivos são pequenos; o espaço mostrado pelo aparelho pode variar.</p><div class="row" style="flex-wrap:wrap">'+[1,2,3].map(n=>button('Guardar grupo '+n,'HZ.download('+n+')',false)).join('')+button('Liberar dados da biblioteca','HZ.clearCache()',false)+'</div><p class="mu" id="hzOffline" role="status"></p></details>';
}
function info(){
 const c=base.coverage;
 return '<details class="card"><summary>Como usar e fontes</summary><p class="mu">A lista de 2013 tem três grupos: 3.500, 3.000 e 1.605. Isso não é uma lista HSK nem o total de caracteres existentes no idioma. Os radicais Kangxi são uma referência de classificação de 214 peças; os dicionários atuais podem agrupá-las de forma diferente.</p><p class="mu">Cobertura desta edição: '+fmt(c.pt)+' com significado em português; '+fmt(c.ids)+' com decomposição gráfica; '+fmt(c.strokes)+' com traços; '+fmt(c.story)+' notas explicativas selecionadas. '+fmt(c.ptReference||0)+' são traduções automáticas de referência (não revisadas individualmente); '+fmt(c.ptMissing||0)+' ainda não têm definição localizada. As peças identificam a forma gráfica, não necessariamente uma origem histórica ou uma palavra independente.</p><a href="hanzi-fontes.txt" target="_blank" rel="noopener">Fontes e licenças dos dados</a></details>';
}
function list(a){stop();choice=-1;selectedRad=-1;epoch++;a.innerHTML=title()+controls()+'<div id="hzResults"></div>'+offline()+info();drawList()}
function describe(ids){
 const op={'⿰':['esquerda e direita',2],'⿱':['acima e abaixo',2],'⿲':['esquerda, centro e direita',3],'⿳':['acima, meio e abaixo',3],'⿴':['envolvimento completo',2],'⿵':['envolvimento por cima',2],'⿶':['envolvimento por baixo',2],'⿷':['envolvimento pela esquerda',2],'⿸':['canto superior esquerdo',2],'⿹':['canto superior direito',2],'⿺':['canto inferior esquerdo',2],'⿻':['sobreposição',2]};
 const cs=Array.from(ids||'');let p=0;
 function node(){let c=cs[p++];if(!c||c==='?'||c==='？')return 'parte não identificada';if(op[c]){let x=[];for(let k=0;k<op[c][1];k++)x.push(node());return op[c][0]+': ('+x.join(' + ')+')'}return c}
 return cs.length?node():'';
}
function pieceHints(ids){
 let found=[...new Set(Array.from(ids||'').filter(c=>!('⿰⿱⿲⿳⿴⿵⿶⿷⿸⿹⿺⿻?？'.includes(c))))];
 return found.map(c=>{
 let r=radMap.has(c)?base.radicals[radMap.get(c)]:base.radicals.find(r=>(r[3]||'').split(/[ ,，、/]+/).includes(c));
 let v=byChar.has(c)?base.chars[byChar.get(c)]:null;
 if(c==='阝')return '<li><b>阝</b> — lado esquerdo: 阜; lado direito: 邑.</li>';
 if(c==='月'||c==='⺼')return '<li><b>'+E(c)+'</b> — pode representar 月 (lua) ou a forma de 肉 (carne), conforme o caractere.</li>';
 let s=r?r[2]:(v&&v[5]);return '<li><b>'+E(c)+'</b>'+(s?' — '+E(s):' — componente gráfico; significado não revisado')+'</li>';
 }).join('');
}
function wordExamples(c){
 if(!examples){examples=new Map();if(typeof DATA!=='undefined'&&DATA.words)DATA.words.slice().sort((a,b)=>(a.hsk||9)-(b.hsk||9)).forEach(w=>{
  if(!w.zh||Array.from(w.zh).length<2||!w.pt)return;
  for(const ch of new Set(Array.from(w.zh))){let l=examples.get(ch)||[];if(l.length<5&&!l.some(x=>x.zh===w.zh)){l.push(w);examples.set(ch,l)}}
 })}
 let ws=examples.get(c)||[];
 if(c==='家'){
  ws=[{zh:'回家',pinyin:'huí jiā',pt:'voltar para casa'},{zh:'我家',pinyin:'wǒ jiā',pt:'minha casa/minha família'},{zh:'家庭',pinyin:'jiātíng',pt:'família; núcleo familiar'},{zh:'家人',pinyin:'jiārén',pt:'familiares'}];
 }
 return ws.length?'<div class="card"><h3>Palavras em contexto</h3>'+ws.map(w=>'<div class="row" style="align-items:center;margin:8px 0"><div style="flex:1"><b>'+E(w.zh)+'</b> · '+E(w.pinyin)+'<br><span class="mu">'+E(w.pt)+'</span></div><button class="ghost" type="button" data-zh="'+E(w.zh)+'" onclick="speak(this.dataset.zh)">Ouvir</button></div>').join('')+'</div>':'';
}
function showChar(i){
 if(!base||!base.chars[i])return;stop();choice=i;selectedRad=-1;let token=++epoch,r=base.chars[i],a=$('app');
 a.innerHTML=title()+button('← Resultados','HZ.back()',false)+'<div class="card center"><div class="hanzi" style="font-size:76px;line-height:1.25">'+E(r[0])+'</div><div class="pinyin" style="font-size:24px">'+E(r[1])+'</div><p>'+E(r[5]||'Sem definição localizada nas fontes')+'</p>'+((r[6]&&r[6]!=='manual'&&r[6]!=='curso')?'<p class="mu">Tradução automática de referência, não revisada individualmente. Fonte: '+E(({mmh:'Make Me a Hanzi',cedict:'CC-CEDICT',unihan:'Unicode Unihan','cedict-context':'CC-CEDICT (sentido em contexto)',wiktionary:'Wiktionary'})[r[6]]||r[6])+(r[7]?' · original: '+E(r[7]):'')+'</p>':'')+'<p class="mu">Grupo '+leve(i)+' · '+(r[3]?r[3]+' traços':'traços não confirmados')+(r[2]?' · radical: '+E(r[2]):' · radical não confirmado')+'</p><div class="row" style="justify-content:center">'+button('Ouvir','HZ.audio('+i+')',false)+button('Ver ordem dos traços','HZ.trace('+i+')',false)+button('Ver palavras com este caractere','HZ.words('+i+')',false)+'</div><p class="mu">O áudio do aparelho pode escolher outra leitura em caracteres polifônicos; ouça palavras em contexto.</p><div id="hanziStroke"></div></div>'+
 (r[4]?'<div class="card"><h3>Formas tradicionais relacionadas</h3><p class="hanzi" style="font-size:26px">'+E(r[4])+'</p><p class="mu">Correspondências variam pelo sentido; o próprio caractere simplificado também pode existir na escrita tradicional.</p></div>':'')+'<div id="hzDetail" class="card"><p class="mu">Carregando composição gráfica…</p></div>'+(typeof mcUsageCard==='function'?mcUsageCard(r[0]):'')+wordExamples(r[0])+(window.HanziLogic?HanziLogic.related(r[0]):'')+'<div class="card"><a target="_blank" rel="noopener" href="https://www.mdbg.net/chinese/dictionary?page=worddict&amp;wdqb='+encodeURIComponent(r[0])+'">Consultar também em dicionário externo</a></div>';
 chunk(i).then(arr=>{
  if(token!==epoch||!$('hzDetail'))return;
  const d=arr[i%500]||[], ids=d[0];
  $('hzDetail').innerHTML='<h3>Como as peças se encaixam</h3>'+(ids?'<p class="mu">Estrutura gráfica: '+E(describe(ids))+'</p>'+(pieceHints(ids)?'<ul>'+pieceHints(ids)+'</ul>':''):'<p class="mu">Decomposição gráfica ainda não disponível nesta base.</p>')+'<p class="mu">A função de cada peça depende do caractere. Essa análise visual não é uma tradução literal nem prova de origem histórica.</p>'+(d[2]?'<h3>Explicação e macete</h3><p>'+E(d[2])+'</p>':'<p class="mu">Historinha ou etimologia individual ainda não revisada. Nenhuma origem foi inventada.</p>')+(!r[5]&&d[1]?'<h3>Sentido de referência (inglês)</h3><p>'+E(d[1])+'</p>':!r[5]?'<p class="mu">Não há definição disponível nesta base.</p>':'');
 }).catch(()=>{if(token===epoch&&$('hzDetail'))$('hzDetail').innerHTML='<p class="mu">Não foi possível carregar os detalhes. Verifique a conexão ou tente novamente.</p>'+button('Tentar novamente','HZ.open('+i+')',false)});
 window.scrollTo(0,0);
}
function showRad(i){
 const r=base.radicals[i];if(!r)return;stop();choice=-1;selectedRad=i;epoch++;
 $('app').innerHTML=title()+button(fromSearch?'← Resultados':'← Radicais','HZ.back()',false)+'<div class="card center"><div class="hanzi" style="font-size:70px">'+E(r[0])+'</div><div class="pinyin">'+E(r[1])+'</div><p>'+E(r[2])+'</p><p class="mu">Radical Kangxi '+(i+1)+(r[3]?' · variantes: '+E(r[3]):'')+'</p>'+button('Ouvir','HZ.radAudio('+i+')',false)+'</div><div class="card"><p>O radical é uma maneira de classificar caracteres. Ele pode dar pista de sentido, mas não é garantia do significado nem da pronúncia.</p>'+((r[0]==='阜'||r[0]==='邑')?'<p class="mu">A forma 阝 à esquerda corresponde a 阜; à direita, a 邑. A busca por forma gráfica pode retornar ambos.</p>':'')+(r[0]==='肉'?'<p class="mu">Em partes do corpo, a forma ⺼ ou 月 pode corresponder a 肉. A busca é pela forma registrada na fonte.</p>':'')+button('Ver caracteres relacionados','HZ.useRad('+i+')',true)+'</div>';
 window.scrollTo(0,0);
}
async function download(n){
 if(downloading)return;const s=$('hzOffline');if(!('caches' in window)){if(s)s.textContent='O navegador não oferece armazenamento offline.';return}
 downloading=true;const start=[0,0,7,13][n],end=[0,7,13,17][n];
 try{
  const cache=await caches.open(CACHE);const urls=[ROOT+'biblioteca.js',ROOT+'index.json',...Array.from({length:end-start},(_,k)=>file(start+k))];
  for(let k=0;k<urls.length;k++){const u=urls[k];if(!(await cache.match(u))){const res=await fetch(u);if(!res.ok)throw Error();await cache.put(u,res.clone())}if($('hzOffline'))$('hzOffline').textContent='Guardando '+(k+1)+' de '+urls.length+' arquivos…'}
  if($('hzOffline'))$('hzOffline').textContent='Grupo '+n+' guardado neste aparelho. Animações de traços podem precisar de internet.';
 }catch(_){if($('hzOffline'))$('hzOffline').textContent='Não foi possível completar o download. Tente novamente com internet e espaço disponível.'}finally{downloading=false}
}
window.HZ={
 mode(m){mode=m;query='';level=0;radical=-1;stroke='';page=0;list($('app'))},
 search(v){query=v;page=0;drawList()},level(v){level=Number(v);page=0;drawList()},stroke(v){stroke=v;page=0;drawList()},
 page(d){page+=d;drawList();$('hzResults').scrollIntoView({block:'start'})},open:showChar,rad:showRad,
 back(){if(fromSearch){choice=-1;selectedRad=-1;fromSearch=false;go('dicionario');return}list($('app'));window.scrollTo(0,0)},clearRad(){radical=-1;page=0;list($('app'))},
 useRad(i){fromSearch=false;mode='chars';query='';radical=i;level=0;stroke='';page=0;list($('app'))},
 words(i){if(window.mcSearchWords)window.mcSearchWords(base.chars[i][0])},
 audio(i){speak(base.chars[i][0])},radAudio(i){speak(base.radicals[i][0])},
 trace(i){const r=base.chars[i];tracAbrir('hanziStroke',r[0],'ver',{chars:[r[0]],pinyin:r[1],pt:r[5],word:{zh:r[0],pinyin:r[1],pt:r[5]}})},
 download, async clearCache(){if(downloading)return;if(!confirm('Liberar apenas os arquivos da biblioteca de caracteres? Seu progresso e as aulas não serão apagados.'))return;try{await caches.delete(CACHE);parts.clear();if($('hzOffline'))$('hzOffline').textContent='Arquivos da biblioteca liberados. O curso e seu progresso continuam guardados.'}catch(_){if($('hzOffline'))$('hzOffline').textContent='Não foi possível liberar o armazenamento.'}},
 leave(){stop();epoch++;if(fromSearch){choice=-1;selectedRad=-1}fromSearch=false}
};
function renderLoaded(a){
 if(window.mcHanziRadStart){window.mcHanziRadStart=false;fromSearch=false;HZ.mode('rad');return}
 const pick=typeof window.mcTakeHanziPick==='function'?window.mcTakeHanziPick():null;
 if(pick){
  const map=pick.kind==='char'?byChar:pick.kind==='rad'?radMap:null;
  const exact=map&&typeof pick.hanzi==='string'?map.get(pick.hanzi):undefined;
  if(exact!==undefined){fromSearch=true;if(pick.kind==='char')showChar(exact);else showRad(exact);return}
  choice=-1;selectedRad=-1;fromSearch=true;epoch++;
  a.innerHTML=title()+'<div class="card"><p>Não foi possível localizar a ficha exata. Volte a Palavras e tente novamente.</p>'+button('← Palavras','HZ.back()',false)+'</div>';return;
 }
 if(choice>=0)showChar(choice);else if(selectedRad>=0)showRad(selectedRad);else list(a);
}
window.hanziRender=function(a){
 if(base){renderLoaded(a);return}
 let token=++epoch;a.innerHTML=title()+'<div class="card"><p role="status">Carregando o índice da biblioteca…</p></div>';
 load().then(()=>{if(token===epoch&&tab==='hanzi')renderLoaded(a)}).catch(()=>{if(token===epoch&&tab==='hanzi')a.innerHTML=title()+'<div class="card"><p>Não foi possível carregar a biblioteca. Na primeira visita, é necessário ter internet.</p>'+button('Tentar novamente','render()',false)+'</div>'})
};
})();
