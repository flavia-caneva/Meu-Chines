const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs');
const code=fs.readFileSync('hanzi-logica.js','utf8');
const data={words:[{zh:'人',pinyin:'rén',pt:'pessoa',hsk:1},{zh:'日',pinyin:'rì',pt:'dia',hsk:1},{zh:'女儿',pinyin:'nǚ ér',pt:'filha',hsk:1},{zh:'上',pinyin:'shàng',pt:'acima',hsk:1},{zh:'休息',pinyin:'xiūxi',pt:'descansar',hsk:2},{zh:'难',pinyin:'nán',pt:'difícil',hsk:3},{zh:'罕',pinyin:'hǎn',pt:'raro',hsk:1}]};
const index={chars:[['上','shàng','一',3,'','acima'],['人','rén','人',2,'','pessoa'],['日','rì','日',4,'','dia'],['女','nǚ','女',3,'','mulher'],['儿','ér','儿',2,'','criança'],['休','xiū','亻',6,'','descansar','manual'],['难','nán','隹',10,'','difícil'],['罕','hǎn','冖',7,'','raro','mmh']]};
let time='2026-12-30T12:00:00',scope='guest',level=1,storage=new Map();
class FakeDate extends Date{constructor(...a){super(...(a.length?a:[time]))}}
const ctx={Date:FakeDate,DATA:data,MC_HANZI_INDEX:index,S:{known:{}},nivelAtual:()=>level,mcScopedKey:k=>k+':'+scope,hojeStr:d=>(d||new FakeDate()).toISOString().slice(0,10),localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},render(){},mapaModoIr(){}};
vm.createContext(ctx);vm.runInContext(code,ctx);
const H=ctx.HanziLogic,k=()=>('meuChinesHanziMinuto:'+scope),state=()=>JSON.parse(storage.get(k()));
let html=H.daily();assert.match(html,/Caractere novo/);const first=state().daily;assert.equal(first,'人');assert.match(html,/rén/);assert.match(html,/Macete visual/);assert.match(html,/Próximo Hanzi/);
H.daily();assert.equal(state().hist[first].seen,1);
H.rateMinute('good',first);assert.equal(state().hist[first].next,'2027-01-02');assert.equal(state().hist[first].stage,1);
H.rateMinute('good',first);assert.equal(state().hist[first].stage,1);
H.minuteAction('next');const second=state().current;assert.notEqual(second,first);assert.equal(state().daily,first);H.rateMinute('again',second);assert.equal(state().hist[second].next,'2026-12-31');
H.minuteAction('daily');assert.equal(state().current,first);
time='2026-12-31T12:00:00';H.daily();assert.equal(state().daily,second);assert.equal(state().mode,'review');assert.equal(H.minuteStatus().due,1);
H.rateMinute('good',second);assert.equal(state().hist[second].next,'2027-01-03');assert.equal(state().hist[second].seen,2);
const seen=new Set([first,second]);for(let i=0;i<3;i++){H.minuteAction('next');assert.ok(!seen.has(state().current));seen.add(state().current)}
const last=state().current;H.minuteAction('next');assert.equal(state().current,last);assert.ok(!state().hist['罕']);assert.ok(!state().hist['休']);
time='2027-01-02T12:00:00';H.daily();assert.match(H.daily(),/Revisão espaçada/);assert.ok(seen.has(state().current));
level=2;H.minuteAction('new');assert.equal(state().current,'休');assert.ok(!state().hist['难']);
scope='alice';H.daily();assert.ok(['人','日','女','上','儿','休'].includes(state().daily));assert.equal(Object.keys(state().hist).length,1);scope='guest';assert.ok(Object.keys(state().hist).length>1);
const old='meuChinesHanziLogica:guest';storage.set(old,JSON.stringify({'forest':{ok:true,next:'2027-01-04'}}));H.start();assert.match(H.quiz(),/Desafio de lógica/);assert.equal(JSON.parse(storage.get(old)).forest.ok,true);
scope='broken';storage.set(k(),'not json');assert.match(H.daily(),/não serão substituídos/);assert.equal(storage.get(k()),'not json');
console.log('OK: rotação, persistência, virada diária, revisão, intervalo, filtros HSK, fontes, isolamento, legado e proteção de dados');

// Regression: all nine historical questions answered today must never alternate.
scope='loop';time='2027-01-05T12:00:00';level=1;
const lk='meuChinesHanziLogica:'+scope;
const legacy=Object.fromEntries(H.questions.map(q=>[q[0],{ok:true,last:'2027-01-05',next:'2027-01-08'}]));
storage.set(lk,JSON.stringify(legacy));
H.start();let prompts=new Set();
for(let i=0;i<5;i++){const page=H.quiz();const prompt=page.match(/<\/p><p>([^<]+)<\/p>/)?.[1];assert.ok(prompt);assert.ok(!prompts.has(prompt));prompts.add(prompt);assert.ok(!H.questions.some(q=>q[1]===prompt));H.record(0);H.next()}
assert.equal(prompts.size,5);assert.match(H.quiz(),/Tudo revisado por hoje/);
H.start();assert.match(H.quiz(),/Tudo revisado por hoje/);assert.equal(Object.keys(JSON.parse(storage.get(lk))).length,14);
for(const [id,r] of Object.entries(legacy))assert.deepEqual(JSON.parse(storage.get(lk))[id],r);
time='2027-01-06T12:00:00';H.start();assert.match(H.quiz(),/Desafio de lógica/);assert.ok(!H.quiz().includes(H.questions[0][1]));
scope='no-data';let orig=ctx.DATA;ctx.DATA={words:[]};H.start();const fixed=new Set();for(let i=0;i<9;i++){const page=H.quiz(),prompt=page.match(/<\/p><p>([^<]+)<\/p>/)?.[1];assert.ok(prompt&&!fixed.has(prompt));fixed.add(prompt);H.record(0);H.next()}assert.match(H.quiz(),/Tudo revisado por hoje/);ctx.DATA=orig;
scope='corrupt-logic';storage.set('meuChinesHanziLogica:corrupt-logic','invalid');H.start();H.record(0);assert.match(H.quiz(),/não pôde ser salvo/);H.next();assert.equal(storage.get('meuChinesHanziLogica:corrupt-logic'),'invalid');
console.log('OK: regressão do loop, 5 perguntas novas, conclusão, revisão, histórico legado preservado, banco vazio e dados corrompidos');
