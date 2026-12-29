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
 const c=vm.createContext({DATA:initial,MC_DIC_CHARS:data('MC_DIC_CHARS'),MC_HANZI_INDEX:data('MC_HANZI_INDEX'),window:{},query:'',filterHsk:'todos',hskAberto:()=>true});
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
 assert.ok(index.chars.filter(r=>r[1]&&r[5]).every(r=>have.has(r[0])||c.dicLibraryId(r[0])>=0));
 const before=words.length;c.mcRegisterDictionaryExtras(words,c.DATA.lessons);assert.equal(words.length,before);
 assert.equal(search('','1').length,150);
 assert.equal(search('','7').length,prior.filter(w=>w.mcBridge).length);
 assert.equal(search('','4').length,588);assert.equal(search('','5').length,1298);assert.equal(search('','6').length,2500);assert.ok(search('历史','4').every(x=>!x.consulta));
 assert.ok(search('','0').every(x=>!x.w.mcDictionaryChar));
 assert.ok(search('论证').some(x=>x.w.mcBridge));
 assert.ok(words.every(w=>w.zh&&w.pinyin&&w.pt));
});

test('índice unificado: todos os 8.105 caracteres e 214 radicais, com as leituras originais',()=>{
 const {c,search}=setup(),index=JSON.parse(fs.readFileSync(path.join(__dirname,'..','hanzi-index.json'),'utf8'));
 assert.deepEqual(serial(c.MC_HANZI_INDEX),index);
 const rows=c.dicLibraryIndex();assert.equal(rows.length,8319);
 const chars=rows.filter(r=>r.libraryKind==='char'),radicals=rows.filter(r=>r.libraryKind==='rad');
 assert.equal(chars.length,8105);assert.equal(radicals.length,214);
 for(const r of chars.concat(radicals)){
  assert.equal(c.dicRank(r.index,'',r.w.zh,'','',false),0);
  for(const reading of r.index.pinyin.filter(Boolean))assert.ok(c.dicRank(r.index,reading,'x-not-hanzi',reading,reading,false)<=1);
 }
 assert.equal(c.dicLibraryId('怎'),index.chars.findIndex(r=>r[0]==='怎'));
 const word=search('怎').find(r=>r.w.zh==='怎');assert.equal(word.libraryKind,'char');assert.equal(word.w.pt,'como; de que maneira');
 assert.ok(search('zen3').some(r=>r.w.zh==='怎'&&r.rank<=1));
 assert.ok(search('師').some(r=>r.w.zh==='师'&&r.libraryKind==='char'));
 assert.ok(search('氵').some(r=>r.libraryKind==='rad'&&r.w.zh==='水'));
 assert.ok(search('traço vertical').some(r=>r.libraryKind==='rad'&&r.w.zh==='丨'));
 assert.equal(search('上').filter(r=>r.w.zh==='上'&&r.libraryKind==='char').length,0);
 assert.ok(search('sem definição localizada nas fontes').every(r=>r.w.pt));
 assert.equal(index.coverage.pt,index.chars.filter(r=>r[5]).length);
 assert.equal(index.coverage.ptMissing,8105-index.coverage.pt);
 assert.ok(index.coverage.pt>=7900);
 for(const [hanzi,pinyin,meaning] of [['狠','hen3','cruel'],['痕','hen2','cicatriz'],['怎','zen3','como'],['上','shang','cima'],['们','men','plural']]){
  assert.ok(search(pinyin).some(r=>r.w.zh===hanzi&&r.w.pt.includes(meaning)));
  assert.ok(search(meaning).some(r=>r.w.zh===hanzi));
 }
 assert.ok(index.chars.filter(r=>r[6]&&r[6]!=='manual'&&r[6]!=='curso').every(r=>r[5]&&r[7]));
 assert.ok(search('','4').every(r=>!r.libraryKind));
 assert.ok(search('','7').every(r=>!r.libraryKind));
 assert.ok(search('','0').every(r=>!r.libraryKind));
});
test('acesso HSK 1–9 não grava aprovação nem desbloqueio fictício',()=>{
 const state={hskAbertos:{4:'2026-01-01'},known:{你:true},provasFinais:{1:{nota:7}}};
 const c=vm.createContext({S:state,save(){throw Error('Não pode gravar progresso ao consultar');},podeAbrir:()=>false});
 vm.runInContext(html.slice(html.indexOf('function hskAberto(n)'),html.indexOf('function checarDesbloqueio()')),c);
 for(let n=1;n<=9;n++)assert.equal(c.hskAberto(n),true);
 assert.equal(c.nivelAtual(),1);
 assert.deepEqual(state,{hskAbertos:{4:'2026-01-01'},known:{你:true},provasFinais:{1:{nota:7}}});
});
test('abrir ficha de biblioteca a partir de Palavras e voltar, sem rede para carregar o índice',async()=>{
 const {c}=setup();
 const app={innerHTML:''},detail={innerHTML:''},calls=[];let pick={kind:'char',index:c.dicLibraryId('怎')};
 const box={MC_HANZI_INDEX:serial(c.MC_HANZI_INDEX),DATA:{words:[]},tab:'hanzi',document:{getElementById:id=>id==='app'?app:id==='hzDetail'?detail:null},window:{scrollTo(){},mcTakeHanziPick(){const r=pick;pick=null;return r}},fetch:async url=>{calls.push(url);throw Error('offline')},go(t){box.tab=t;box.window.HZ.leave()}};
 vm.createContext(box);vm.runInContext(fs.readFileSync(path.join(__dirname,'..','hanzi-biblioteca.js'),'utf8'),box);
 box.window.hanziRender(app);await new Promise(resolve=>setImmediate(resolve));
 assert.match(app.innerHTML,/怎/);assert.match(app.innerHTML,/como; de que maneira/);assert.ok(!calls.includes('hanzi-index.json'));
 box.window.HZ.back();assert.equal(box.tab,'dicionario');
 box.tab='hanzi';pick={kind:'rad',index:c.MC_HANZI_INDEX.radicals.findIndex(r=>r[0]==='水')};box.window.hanziRender(app);
 assert.match(app.innerHTML,/Radical Kangxi/);assert.match(app.innerHTML,/← Resultados/);
 box.window.HZ.back();assert.equal(box.tab,'dicionario');
});

test('revisão individual de caracteres: termos corrigidos e status preservados',()=>{
 const {search,c}=setup();
 const index=c.MC_HANZI_INDEX;
 for(const [zh,py,pt] of [['姜','jiang1','gengibre'],['浪','lang4','onda'],['锡','xi1','estanho'],['键','jian4','tecla'],['泵','beng4','bomba'],['上','shang4','superior'],['们','men','plural']]){
  const r=index.chars.find(x=>x[0]===zh);assert.ok(r[5].includes(pt),zh);
  assert.ok(search(py).some(x=>x.w.zh===zh&&x.w.pt.includes(pt)),zh);
  if(!['上','们'].includes(zh))assert.equal(r[6],'manual');
 }
 assert.equal(index.coverage.ptReference,index.chars.filter(r=>r[5]&&r[6]&&!['manual','curso'].includes(r[6])).length);
 assert.equal(index.coverage.ptManual,index.chars.filter(r=>r[6]==='manual').length);
 assert.equal(index.coverage.ptMissing,index.chars.filter(r=>!r[5]).length);
 assert.ok(search('受伤').some(x=>x.w.zh==='受伤'&&x.w.pt.includes('sofrer ferimentos')));
 assert.ok(search('消毒').some(x=>x.w.zh==='消毒'&&x.w.pt.includes('desinfetar')));
});

test('auditoria Taranov: novas consultas em família e saúde sem nível fictício',()=>{
 const {c,search}=setup();
 for(const [zh,py,pt,tema] of [["出生日期","chūshēng rìqī","data de nascimento","Família e identificação"],["出生地","chūshēngdì","local de nascimento; lugar onde nasceu","Família e identificação"],["身高","shēngāo","altura de uma pessoa; estatura","Família e identificação"],["父母","fùmǔ","pais; pai e mãe","Família e identificação"],["孙女","sūnnǚ","neta; tradicionalmente, filha do filho","Família e identificação"],["堂兄弟","tángxiōngdì","primos homens, filhos de irmãos do pai","Família e identificação"],["表兄弟","biǎoxiōngdì","primos homens, filhos de irmãs do pai ou de irmãos e irmãs da mãe","Família e identificação"],["孩子们","háizimen","crianças; grupo de crianças","Família e identificação"],["胃炎","wèiyán","gastrite","Saúde e medicina"],["支气管炎","zhīqìguǎnyán","bronquite","Saúde e medicina"],["食物中毒","shíwù zhòngdú","intoxicação alimentar","Saúde e medicina"],["便秘","biànmì","constipação intestinal; prisão de ventre","Saúde e medicina"],["阑尾炎","lánwěiyán","apendicite","Saúde e medicina"],["糖尿病","tángniàobìng","diabetes mellitus; diabetes","Saúde e medicina"],["流感","liúgǎn","gripe; influenza","Saúde e medicina"]]){
  const rows=search(zh).filter(x=>x.w.zh===zh&&!x.libraryKind);
  assert.equal(rows.length,1,zh);assert.equal(rows[0].w.pinyin,py);assert.equal(rows[0].w.pt,pt);
  assert.equal(rows[0].w.hsk,0);assert.equal(rows[0].w.tema,tema);
  assert.ok(search(py).some(x=>x.w.zh===zh&&x.rank<=1));
 }
 assert.ok(search('孙子').some(x=>x.w.zh==='孙子'&&x.w.pt.includes('neto')&&!x.w.pt.includes('neto; filho')));
 assert.ok(search('这么').length);assert.ok(search('么').some(x=>x.w.zh==='么'&&x.w.pt.includes('这么')));
 assert.ok(search('便秘').some(x=>x.w.pinyin==='biànmì'));
});
test('deduplicação na consulta geral preserva acepções e filtros de estudo',()=>{
 const {search}=setup();
 assert.equal(search('上班').filter(x=>x.w.zh==='上班').length,1);
 assert.equal(search('尝').filter(x=>x.w.zh==='尝').length,1);
 assert.equal(search('发').filter(x=>x.w.zh==='发'&&x.w.pinyin==='fā').length,1);
 assert.equal(search('花').filter(x=>x.w.zh==='花').length,2);
 assert.ok(search('尝','3').some(x=>x.w.zh==='尝'));
 assert.ok(search('尝','4').some(x=>x.w.zh==='尝'));
});
