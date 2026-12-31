const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../hanzi-logica.js'),'utf8');
function setup(){const m=new Map();let scope='a';const c=vm.createContext({localStorage:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},mcScopedKey:k=>k+scope,hojeStr:d=>(d||new Date()).toISOString().slice(0,10),mapaModoIr(){},render(){}});vm.runInContext(src,c);return {c,H:c.HanziLogic,m,setScope:s=>scope=s}}
test('seis seções recolhíveis e fontes, sem duplicar páginas antigas',()=>{const {H}=setup();const html=H.home();for(const n of ['Radicais e pecinhas','Famílias fonéticas','Posição e transformação','Formação de caracteres','Ordem e formação de palavras','Desafios de lógica'])assert.ok(html.includes(n));assert.equal((html.match(/<details/g)||[]).length,7);assert.match(html,/não etimologia/);assert.match(html,/MDBG/);assert.match(html,/mapaModoIr\('quebra'\)/)});
test('pares têm inversão literal e significado distinto; consulta por hanzi e escaping',()=>{const {H}=setup();for(const [a,b] of H.pairs){assert.equal([...a[0]].reverse().join(''),b[0]);assert.notEqual(a[2],b[2]);assert.ok(H.related(a[0]).includes(b[0]))}assert.match(H.related('学生'),/Ficha de 学/);assert.doesNotMatch(H.related('<script>'),/script/);assert.equal(H.related('abc'),'')});
test('desafio grava apenas uma resposta por questão, conta isolada e sem gravação ao abrir',()=>{const {H,m,setScope}=setup();H.start();assert.equal(m.size,0);H.record(0);const before=[...m];assert.equal(m.size,1);H.record(1);assert.deepEqual([...m],before);assert.match(H.quiz(),/Correto/);setScope('b');assert.doesNotMatch(H.quiz(),/Correto/);assert.equal(m.size,1);H.record(1);assert.equal(m.size,2);assert.match(H.daily(),/Hanzi em 1 minuto/);assert.doesNotMatch(H.daily(),/Não foi possível acessar o histórico/);});
test('perguntas têm opções únicas e respostas válidas',()=>{const {H}=setup();assert.equal(new Set(H.questions.map(q=>q[0])).size,H.questions.length);for(const q of H.questions){assert.ok(q[3]>=0&&q[3]<q[2].length);assert.equal(new Set(q[2]).size,q[2].length)}});

test('Hanzi em 1 minuto: nível da aula real, revisão vencida antes do novo, sem loop nem falsa conclusão',()=>{
 const {c,H,m,setScope}=setup();let today='2026-12-30';
 c.hojeStr=d=>d?d.toISOString().slice(0,10):today;
 c.nivelAtual=()=>6; // desbloqueio ou progresso antigo não deve elevar a seleção
 c.S={done:{},cursoEventos:[],known:{}};
 c.__curso433={lessons:()=>[{id:'saudacoes',palavras:[['nǐ','你','você']],frases:[]}],meta:{saudacoes:{nivel:1}}};
 c.DATA={words:[{zh:'你',hsk:1,pinyin:'nǐ',pt:'você'},{zh:'人',hsk:1,pinyin:'rén',pt:'pessoa'},{zh:'日',hsk:1,pinyin:'rì',pt:'dia'},{zh:'机',hsk:4,pinyin:'jī',pt:'máquina'}]};
 c.MC_HANZI_INDEX={chars:[['你','nǐ','亻',7,'','você','manual'],['人','rén','人',2,'','pessoa','manual'],['日','rì','日',4,'','dia','manual'],['机','jī','木',6,'','máquina','manual']]};
 const before=JSON.stringify([...m]);assert.equal(H.minuteStatus().level,1);assert.equal(H.minuteStatus().fresh,3);assert.equal(JSON.stringify([...m]),before);
 const key='meuChinesHanziMinutoa',read=()=>JSON.parse(m.get(key));
 assert.match(H.daily(),/Hanzi em 1 minuto/);assert.equal(read().current,'你');assert.equal(read().hist['你'].rated,'');
 H.minuteAction('next');const second=read().current;assert.notEqual(second,'你');assert.notEqual(second,'机');
 H.minuteAction('next');const third=read().current;assert.notEqual(third,second);assert.notEqual(third,'你');
 H.minuteAction('next');assert.equal(read().current,third); // no loop through already viewed new characters
 assert.equal(H.minuteStatus().ratedToday,0);
 today='2026-12-31';H.daily();const due=read().current;assert.equal(read().mode,'review');assert.equal(H.minuteStatus().due,3); // merely viewing cannot clear the review
 let observed=[];c.mcCoachHanzi=(ch,val)=>observed.push([ch,val]);
 H.rateMinute('again',due);assert.equal(H.minuteStatus().due,2);assert.equal(read().hist[due].next,'2027-01-01');assert.deepEqual(observed,[[due,'again']]);
 H.rateMinute('good',due);assert.equal(observed.length,1);
 H.minuteAction('next');assert.notEqual(read().current,due);
 setScope('b');assert.equal(H.minuteStatus().ratedToday,0);assert.equal(H.minuteStatus().fresh,3);
});
