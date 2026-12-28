const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const data=name=>JSON.parse(html.match(new RegExp('^var '+name+'=(.*);$','m'))[1]);
const serial=x=>JSON.parse(JSON.stringify(x));
function setup(){
 const initial=data('DATA');
 initial.words.push(...data('HSK456').map(a=>({zh:a[0],pinyin:a[1],pt:a[2],hsk:a[3]})),...data('COMPLEMENTOS_DIDATICOS'));
 const course=data('mcCurriculumExtension').concat(data('mcAdvancedCourse'));
 initial.lessons.push(...course.map(a=>({palavras:a[6]})));
 const c=vm.createContext({DATA:initial,MC_DIC_CHARS:data('MC_DIC_CHARS'),query:'',filterHsk:'todos',hskAberto:n=>n<4});
 function run(a,b){vm.runInContext(html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a))),c)}
 vm.runInContext(html.match(/^function strip\(s\).*$/m)[0],c);
 run('function mcRegisterBridgeWords(','mcRegisterBridgeWords(DATA.words');
 c.mcRegisterBridgeWords(initial.words,course);
 const prior=serial(initial.words);
 run('function mcRegisterDictionaryExtras(','mcRegisterDictionaryExtras(DATA.words');
 c.mcRegisterDictionaryExtras(initial.words,initial.lessons);
 run('var _indiceBusca=null;','/* ===== busca online');
 return {c,prior,search(q,level='todos'){c.query=q;c.filterHsk=level;return serial(c.filtered())}};
}
test('shang e men sem tons: caracteres exatos aparecem antes de compostos',()=>{
 const {search}=setup();
 for(const [q,char,meaning] of [['shang','上','em cima'],['men','们','sufixo de plural'],['xia','下','embaixo'],['zhong','中','meio']]){
  const r=search(q);assert.equal(r[0].w.zh,char);assert.ok(r[0].w.pt.includes(meaning));
  const firstPartial=r.findIndex(x=>x.rank>1);
  assert.ok(firstPartial>0);assert.ok(r.slice(0,firstPartial).every(x=>Array.from(x.w.zh).length===1));
 }
 assert.ok(search('men').some(x=>x.w.zh==='门'&&x.rank<=1));
});
test('pinyin tonal, neutro, numerado e leituras alternativas',()=>{
 const {search}=setup();
 for(const [q,char] of [['shàng','上'],['shang4','上'],['mén','门'],['men','们'],['zhòng','中'],['děi','得'],['dì','地']]){
  assert.ok(search(q).some(x=>x.w.zh===char&&x.rank===0),q);
 }
 assert.equal(search('mén')[0].w.zh,'门');
 assert.equal(search('shàng')[0].w.zh,'上');
});
test('hanzi e português exatos, português sem acentos, pinyin unido ou separado',()=>{
 const {search}=setup();
 assert.equal(search('上')[0].w.zh,'上');assert.equal(search('们')[0].w.zh,'们');
 for(const q of ['em cima','superior','sufixo de plural','embaixo'])assert.ok(search(q).some(x=>x.rank<=2),q);
 assert.equal(search('sufixo de plural')[0].w.zh,'们');assert.equal(search('superior')[0].w.zh,'上');
 assert.ok(search('familia').some(x=>x.w.zh==='家庭'&&x.rank<=2));
 for(const q of ['jiating','jiā tíng','jia1ting2'])assert.ok(search(q).some(x=>x.w.zh==='家庭'&&x.rank<=1));
 for(const q of ['nǚ','nv','nü','nu:'])assert.ok(search(q).some(x=>x.w.zh==='女'&&x.rank<=1));
 assert.ok(!search('nu').some(x=>x.w.zh==='女'&&x.rank<=1));
 assert.deepEqual(search('--------'),[]);
});
test('todos os níveis: entradas, índices e metas originais intactos; caracteres de consulta sem HSK inventado',()=>{
 const {c,prior,search}=setup();
 assert.deepEqual(serial(c.DATA.words.slice(0,prior.length)),prior);
 const words=c.DATA.words,counts=[1,2,3,4,5,6].map(n=>words.filter(w=>w.hsk===n).length);
 assert.deepEqual(counts,[150,150,300,588,1298,2500]);
 assert.equal(words.filter(w=>w.mcBridge).length,prior.filter(w=>w.mcBridge).length);
 const additions=words.slice(prior.length);assert.ok(additions.length>=500);
 assert.ok(additions.every(w=>w.zh&&w.pinyin&&w.pt&&w.hsk===0));
 const index=JSON.parse(fs.readFileSync(path.join(__dirname,'..','hanzi-index.json'),'utf8'));
 const have=new Set(words.map(w=>w.zh));
 assert.ok(index.chars.filter(r=>r[1]&&r[5]).every(r=>have.has(r[0])));
 const before=words.length;c.mcRegisterDictionaryExtras(words,c.DATA.lessons);assert.equal(words.length,before);
 assert.equal(search('','1').length,150);
 assert.equal(search('','7').length,prior.filter(w=>w.mcBridge).length);
 assert.ok(search('历史','4').length===0||search('历史','4').every(x=>x.consulta));
 assert.ok(search('','0').every(x=>!x.w.mcDictionaryChar));
 assert.ok(search('论证').some(x=>x.w.mcBridge));
 assert.ok(words.every(w=>w.zh&&w.pinyin&&w.pt));
});
