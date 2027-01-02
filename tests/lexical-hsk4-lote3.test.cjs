const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const html=fs.readFileSync('index.html','utf8'),pos=fs.readFileSync('gramatica-visual.js','utf8'),sw=fs.readFileSync('sw.js','utf8');
const rows=JSON.parse(html.match(/^var HSK456=(.*);$/m)[1]),ledger=JSON.parse(fs.readFileSync('docs/revisao-lexical-2027-01-02-hsk4.json','utf8'));
const c=vm.createContext({esc:s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;')});vm.runInContext(pos,c);
test('lote HSK 4: 14 entradas por identidade, classes e fontes correspondem ao material publicado',()=>{
 assert.equal(ledger.length,14);
 for(const d of ledger){const r=rows.filter(w=>w[0]===d.hanzi&&w[1]===d.pinyin&&w[3]===4);assert.equal(r.length,1,d.hanzi);assert.equal(r[0][2],d.depois_pt);assert.deepEqual(JSON.parse(JSON.stringify(c.mcClassList(d.hanzi))),d.classes);assert.ok(c.mcClassWord(d.hanzi,true).includes('verbete consultado'));assert.ok(d.fontes.every(x=>x.startsWith('https://')));}
 assert.match(rows.find(w=>w[0]==='博士')[2],/título acadêmico/);assert.doesNotMatch(rows.find(w=>w[0]==='超过')[2],/outstrip/);
});
test('preserva contagem HSK e cache integral dos recursos da gramática',()=>{
 assert.deepEqual([4,5,6].map(n=>rows.filter(w=>w[3]===n).length),[588,1298,2500]);
 assert.match(html,/gramatica-visual\.js\?v=469/);assert.ok(sw.includes("'gramatica-visual.js?v=469'"));
 for(const zh of ['我按时上班。','我按照计划学习。','我明天报名。']){assert.ok(html.includes(zh));assert.ok(c.mcClassParts(['',zh,''],false).includes('mc-pos-tile'));assert.equal(c.mcClassParts(['',zh,''],true),'');}
});
