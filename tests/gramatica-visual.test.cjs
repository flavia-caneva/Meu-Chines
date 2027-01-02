const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8'),js=fs.readFileSync('gramatica-visual.js','utf8'),sw=fs.readFileSync('sw.js','utf8');
const ctx={esc:s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x])),tonePinyin:s=>s,regImersao:false};
vm.createContext(ctx);vm.runInContext(js,ctx);
const start=html.indexOf('var REGRINHAS='),end=html.indexOf('var regNiveisAbertos=',start);
vm.runInContext(html.slice(start,end),ctx);
const ex=ctx.REGRINHAS.flatMap(r=>r[3].flatMap(s=>s[2]));
assert.equal(ex.filter(e=>ctx.MC_CLASS_EX[e[1]]).length>=65,true);
for(const e of ex){let p=ctx.MC_CLASS_EX[e[1]];if(p){assert.equal(p.map(x=>x[0]).join(''),e[1].replace(/[^\u3400-\u9fff]/g,''));for(const t of p)assert.ok(ctx.MC_CLASS_LABELS[t[2]],t[2]);}if(e[3])assert.ok(ctx.mcClassParts(e,false).includes('reg-parte'));}
for(const [zh,type] of [['学习','Verbo'],['漂亮','Adjetivo'],['书','Substantivo'],['我','Pronome'],['也','Advérbio'],['呢','Partícula'],['本','Classificador'],['三','Numeral'],['和','Conjunção'],['们','Sufixo']])assert.ok(ctx.mcClassWord(zh,true).includes(type),zh);
assert.match(ctx.mcClassWord('还',true),/Advérbio.*Verbo/);
assert.match(ctx.mcClassWord('不在词表',true),/ainda não identificada/);
assert.equal(ctx.mcClassParts(['nǐ ne','你呢？','e você?'],true),'');
assert.match(ctx.mcClassParts(['','他比我还忙。',''],false),/Preposição.*Advérbio.*Adjetivo/);
assert.match(ctx.mcClassParts(['','我在家。',''],false),/Verbo/);
assert.match(ctx.mcClassParts(['','我在看书呢。',''],false),/Advérbio/);
assert.doesNotMatch(ctx.mcClassWord('<img src=x>',false),/img/);
assert.match(html,/mcClassWord\(x.w.zh,false\)/);assert.match(html,/mcClassWord\(w.zh,true\)/);
assert.match(html,/gramatica-visual\.js\?v=469/);assert.match(sw,/gramatica-visual\.js\?v=469/);assert.ok(Number(sw.match(/const CACHE='meu-chines-v(\d+)'/)?.[1])>=98);
const words=JSON.parse(html.slice(html.indexOf('var DATA=')+9,html.indexOf(';\n',html.indexOf('var DATA=')))).words;
assert.ok(words.filter(w=>w.hsk>=1&&w.hsk<=3).every(w=>ctx.mcClassList(w.zh).length));
console.log('OK: classes HSK 1–3; múltiplas classes; contexto; exemplos; imersão; entrada desconhecida; lista e ficha; cache.');

