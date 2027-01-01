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
 const app={innerHTML:''},detail={innerHTML:''},calls=[];let pick={kind:'char',index:c.dicLibraryId('怎'),hanzi:'怎'};
 const box={MC_HANZI_INDEX:serial(c.MC_HANZI_INDEX),DATA:{words:[]},tab:'hanzi',document:{getElementById:id=>id==='app'?app:id==='hzDetail'?detail:null},window:{scrollTo(){},mcTakeHanziPick(){const r=pick;pick=null;return r}},fetch:async url=>{calls.push(url);throw Error('offline')},go(t){box.tab=t;box.window.HZ.leave()}};
 vm.createContext(box);vm.runInContext(fs.readFileSync(path.join(__dirname,'..','hanzi-biblioteca.js'),'utf8'),box);
 box.window.hanziRender(app);await new Promise(resolve=>setImmediate(resolve));
 assert.match(app.innerHTML,/怎/);assert.match(app.innerHTML,/como; de que maneira/);assert.ok(!calls.includes('hanzi-index.json'));
 box.window.HZ.back();assert.equal(box.tab,'dicionario');
 box.tab='hanzi';pick={kind:'rad',index:c.MC_HANZI_INDEX.radicals.findIndex(r=>r[0]==='水'),hanzi:'水'};box.window.hanziRender(app);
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

test('auditoria digital: definições revisadas, leituras múltiplas e lacunas preenchidas',()=>{
 const {c,search}=setup();
 for(const [zh,py,pt] of [["匕","bǐ","punhal; colher ou concha antiga"],["刁","diāo","astuto; ardiloso; mal-intencionado"],["亏","kuī","ter prejuízo; faltar; ser injusto com; graças a (亏得)"],["乞","qǐ","implorar; pedir esmola"],["川","chuān","rio; curso d'água; planície"],["夕","xī","anoitecer; crepúsculo; noite"],["勺","sháo","colher; concha; antiga unidade de volume"],["凡","fán","comum; ordinário; todo; qualquer"],["亡","wáng","morrer; perder; desaparecer; fugir"],["丫","yā","forquilha; bifurcação; menina (em compostos)"],["尸","shī","cadáver; em textos antigos, representante ritual do falecido"],["弓","gōng","arco; curvar-se; arquear"],["卫","wèi","guardar; proteger; defender"],["刃","rèn","fio de uma lâmina; gume"],["叉","chā / chá / chǎ / chà","garfo, cruzar (chā); ficar preso (chá); abrir-se (chǎ); em 劈叉, abrir as pernas em espacate (chà)"],["乡","xiāng","campo; zona rural; terra natal; povoado"],["丰","fēng","abundante; farto; fértil"],["丐","gài","mendigo; pedir esmola"],["艺","yì","arte; técnica; habilidade"],["歹","dǎi","mau; perverso; maligno"],["尤","yóu","especialmente; sobretudo; excepcional"],["巨","jù","enorme; gigantesco"],["屯","tún / zhūn","estacionar tropas; armazenar; povoado (tún); em 屯邅, dificuldade (zhūn)"],["戈","gē","arma antiga chinesa com lâmina transversal; adaga-machado"],["互","hù","mútuo; reciprocamente"],["瓦","wǎ / wà","telha; cerâmica; abreviação de watt em 瓦特 (wǎ); cobrir com telhas (wà, literário)"],["曰","yuē","dizer; falar (registro clássico)"],["贝","bèi","concha; búzio; moeda antiga feita de concha"],["夭","yāo","morrer prematuramente; viçoso (literário)"],["仁","rén","benevolência; humanidade; miolo de semente em compostos"],["仆","pū / pú","cair para a frente (pū); criado, servo (pú)"],["仇","chóu / qiú","ódio; inimigo (chóu); sobrenome Qiu (qiú)"],["币","bì","dinheiro; moeda; divisa"],["仍","réng","ainda; continuar; permanecer"],["仅","jǐn","somente; apenas"],["爪","zhǎo / zhuǎ","garra; unha de animal; pata (zhuǎ é comum na fala)"],["父","fù","pai; parente masculino da geração paterna (em compostos)"],["仑","lún","organizar; usado no nome 昆仑"],["凶","xiōng","feroz; cruel; ameaçador; de mau agouro"],["乏","fá","falta de; carecer; cansado"],["仓","cāng","armazém; celeiro; porão de carga"],["匀","yún","uniforme; distribuir por igual"],["乌","wū","corvo; negro; escuro"],["勾","gōu / gòu","atrair; marcar; riscar; enganchar (gōu); em 勾当, negócio ou ato reprovável (gòu)"],["凤","fèng","fênix chinesa (fenghuang); tradicionalmente associada a presságios auspiciosos"],["亢","kàng","elevado; arrogante; excessivo"],["忆","yì","lembrar; recordar; lembrança"],["订","dìng","combinar; firmar um acordo; encomendar; assinar uma publicação"],["户","hù","família; domicílio; porta"],["冗","rǒng","supérfluo; redundante; excessivo"],["讥","jī","zombar; ridicularizar"],["尺","chǐ / chě","régua; unidade chinesa de comprimento de cerca de um terço de metro (chǐ); nota na notação musical tradicional (chě)"],["允","yǔn","permitir; consentir; justo"],["邓","dèng","sobrenome Deng"],["幻","huàn","ilusão; fantasia; miragem"],["刊","kān","publicar; imprimir; publicação periódica"],["击","jī","golpear; bater; atacar; quebrar"],["巧","qiǎo","hábil; engenhoso; oportuno; por coincidência"],["卉","huì","plantas; vegetação (em compostos)"],["甘","gān","doce; agradável; estar disposto a"],["艾","ài / yì","artemísia; moxa (ài); variante antiga de 刈 ou 乂 (yì)"],["古","gǔ","antigo; clássico"],["厉","lì","severo; rigoroso; sobrenome Li; em usos antigos, pedra de amolar"],["夯","hāng / bèn","compactar terra; socador (hāng); variante de 笨, desajeitado (bèn)"],["灭","miè","apagar; extinguir; eliminar; exterminar"],["轧","yà / zhá / gá","esmagar (yà); laminar metal (zhá); comprimir-se numa multidão, conferir contas (gá)"],["占","zhān / zhàn","adivinhar; consultar um oráculo (zhān); ocupar; tomar posse (zhàn)"],["凸","tū","saliente; convexo; protuberante"],["归","guī","retornar; devolver; pertencer a; caber a alguém"],["旦","dàn","amanhecer; papel feminino na ópera chinesa"],["叶","yè / xié","folha; página; lobo anatômico (yè); harmonizar (xié)"],["叮","dīng","picar; insistir; recomendar repetidamente; som de tilintar"],["田","tián","campo; terreno agrícola"],["叭","bā","onomatopeia de ruído súbito ou estalo"],["央","yāng","centro; pedir insistentemente; implorar"],["兄","xiōng","irmão mais velho"],["叽","jī","resmungar; murmurar"],["叩","kòu","bater à porta; prostrar-se em reverência"],["另","lìng","outro; adicional; separadamente"],["叹","tàn","suspirar; exclamar"],["皿","mǐn","vasilha; prato; recipiente raso"],["凹","āo / wā","côncavo; rebaixado (āo); variante de 洼 em nomes (wā)"],["囚","qiú","prisioneiro; encarcerar"],["矢","shǐ","flecha; jurar"],["禾","hé","cereal em pé; planta de grão"],["丘","qiū","colina; monte; sobrenome Qiu"],["仗","zhàng","contar com; empunhar arma; combate"],["仙","xiān","ser imortal ou transcendente da tradição chinesa"],["仪","yí","instrumento; cerimônia; aparência ou porte"],["仔","zǐ / zǎi / zī","minucioso; animal jovem (zǐ); rapaz, filhote (zǎi); em 仔肩, responsabilidade (zī)"],["斥","chì","repreender; censurar; expulsar"],["匆","cōng","apressadamente; com pressa"],["犯","fàn","infringir; cometer erro ou crime; infrator; reincidir"],["饥","jī","fome; faminto"],["帆","fān","vela de embarcação"],["赤","chì","vermelho; escarlate; nu; desprovido"],["村","cūn","vilarejo; aldeia; rústico"],["杉","shān / shā","árvore conífera; abeto chinês (Cunninghamia lanceolata); leitura shā em certos compostos"],["哀","āi","luto; tristeza; lamentar; compadecer-se"],["埃","āi","poeira; pó; ångström (unidade de comprimento)"],["萤","yíng","vaga-lume"],["铝","lǚ","alumínio"],["靴","xuē","bota"],["暇","xiá","folga; tempo livre"],["尻","kāo","nádegas; região do cóccix ou sacro (literário)"],["圬","wū","rebocar; aplicar argamassa; caiar"],["钋","pō","polônio"],["钚","bù","plutônio"],["氦","hài","hélio"],["锂","lǐ","lítio"],["锕","ā","actínio"],["睨","nì","olhar de soslaio; lançar um olhar enviesado"],["垏","lǜ","pequeno talude de terra entre terrenos de cultivo (literário)"],["滧","yáo / xiào","canal natural derivado de um curso de água; usado em topônimos (regional)"]]){
  const r=c.MC_HANZI_INDEX.chars.find(r=>r[0]===zh);assert.equal(r[1],py);assert.equal(r[5],pt);assert.equal(r[6],'manual');
 }
 for(const [py,zh] of [['zhun1','屯'],['ben4','夯'],['ga2','轧'],['wa1','凹'],['zi1','仔'],['lv4','垏'],['yao2','滧']]){
  assert.ok(search(py).some(x=>x.w.zh===zh&&x.rank<=1),zh);
 }
 assert.ok(search('考量').some(x=>x.w.zh==='考量'&&x.w.pinyin==='kǎoliáng'));
 assert.equal(c.MC_HANZI_INDEX.coverage.pt,7997);assert.equal(c.MC_HANZI_INDEX.coverage.ptMissing,108);assert.equal(c.MC_HANZI_INDEX.coverage.ptReference,6442);
});

test('contexto lexical: 也 e 亦 distintos; outras notas por hanzi exato, com fontes',()=>{
 const {c,search}=setup();
 c.esc=s=>String(s).replace(/[&<>"]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[x]));
 for(const [zh,py,term] of [['也','yě','cotidiano'],['亦','yì','literário'],['还','hái','continuidade'],['又','yòu','repetição'],['再','zài','repetição']]){
  const note=c.mcUsageNote(zh);assert.ok(note&&note.sources.length);assert.match(note.py,new RegExp(py));assert.ok(note.zh.includes(zh));assert.ok(note.pt);
  assert.match(c.mcUsageCard(zh),new RegExp(term));assert.match(c.mcUsageCard(zh),/https:\/\//);
  assert.ok(search(zh).some(x=>x.w.zh===zh));
 }
 assert.match(c.mcUsageLabel('也'),/cotidiano/);assert.match(c.mcUsageLabel('亦'),/literário/);
 assert.equal(c.mcUsageNote('也许'),null);assert.equal(c.mcUsageNote('toString'),null);assert.equal(c.mcUsageCard('人'),'');
 const chars=c.MC_HANZI_INDEX.chars;
 assert.equal(new Set(chars.map(r=>r[0])).size,8105);
 chars.forEach((r,i)=>assert.equal(c.dicLibraryId(r[0]),i));
 c.go=t=>assert.equal(t,'hanzi');
 c.mcOpenLibraryResult('char',c.dicLibraryId('也'),'也');
 assert.deepEqual(serial(c.window.mcTakeHanziPick()),{kind:'char',index:c.dicLibraryId('也'),hanzi:'也'});
 assert.equal(c.window.mcTakeHanziPick(),null);
});

test('Biblioteca resolve por hanzi exato mesmo se o índice recebido estiver desatualizado',async()=>{
 const {c}=setup(),app={innerHTML:''},detail={innerHTML:''};
 let pick={kind:'char',index:c.dicLibraryId('亦'),hanzi:'也'};
 const box={MC_HANZI_INDEX:serial(c.MC_HANZI_INDEX),DATA:{words:[]},tab:'hanzi',document:{getElementById:id=>id==='app'?app:id==='hzDetail'?detail:null},window:{scrollTo(){},mcTakeHanziPick(){const r=pick;pick=null;return r}},fetch:async()=>{throw Error('offline')},go(t){box.tab=t;box.window.HZ.leave()},mcUsageNote:c.mcUsageNote,mcUsageCard:zh=>'<div>Contexto '+zh+'</div>'};
 vm.createContext(box);vm.runInContext(fs.readFileSync(path.join(__dirname,'..','hanzi-biblioteca.js'),'utf8'),box);
 box.window.hanziRender(app);await new Promise(resolve=>setImmediate(resolve));
 assert.match(app.innerHTML,/font-size:76px;line-height:1.25">也<\/div>/);assert.match(app.innerHTML,/Contexto 也/);
 pick={kind:'char',index:c.dicLibraryId('也'),hanzi:'亦'};box.window.hanziRender(app);
 assert.match(app.innerHTML,/font-size:76px;line-height:1.25">亦<\/div>/);assert.match(app.innerHTML,/Contexto 亦/);
 pick={kind:'char',index:c.dicLibraryId('也'),hanzi:'não existe'};box.window.hanziRender(app);
 assert.match(app.innerHTML,/Não foi possível localizar a ficha exata/);assert.doesNotMatch(app.innerHTML,/font-size:76px/);
 pick={kind:'rad',index:0,hanzi:'水'};box.window.hanziRender(app);assert.match(app.innerHTML,/font-size:70px">水<\/div>/);
});

test('ficha de Palavras inclui contexto sem alterar estado de estudo',()=>{
 const {c}=setup();c.esc=s=>String(s);c.tonePinyin=s=>s;
 c.S={known:{你:true},fav:{},done:{},wordStatus:{}};c.fichaTrac=()=>'';const before=serial(c.S);
 vm.runInContext(html.slice(html.indexOf('function vFicha(i)'),html.indexOf('function showStrokes(',html.indexOf('function vFicha(i)'))),c);
 const i=c.DATA.words.findIndex(w=>w.zh==='也');assert.ok(i>=0);
 const result=c.vFicha(i);assert.match(result,/Uso e diferenças/);assert.match(result,/Uso cotidiano/);assert.match(result,/Ver detalhes na biblioteca/);
 assert.deepEqual(serial(c.S),before);
 assert.match(html,/mcUsageLabel\(x\.w\.zh\)/);
});

test('auditoria linguística: notas por identidade, exemplos e leituras alternativas',()=>{
 const {c,search}=setup();c.esc=s=>String(s);
 for(const zh of ['行','重','长','乐','着','了','的','地','得','看','会','能','可以','不','没','两','二','个','你','您','土','士','未','末']){
  const n=c.mcUsageNote(zh);assert.ok(n&&n.sources.length&&n.examples.length,zh);
  for(const e of n.examples){assert.ok(e.zh.includes(zh)&&e.py&&e.pt,zh)}
  assert.match(c.mcUsageCard(zh),/Ouvir exemplo/);assert.ok(search(zh).some(x=>x.w.zh===zh),zh);
 }
 assert.equal(c.mcUsageNote('银行'),null);
 for(const [zh,py,meaning] of [['行','hàng','fileira de árvores'],['着','zháo','resultado'],['着','zhuó','pousar'],['了','liǎo','entender'],['的','dī','táxi'],['看','kān','vigiar'],['会','kuài','contabilidade'],['没','mò','afundar']]){
  const r=c.MC_HANZI_INDEX.chars.find(r=>r[0]===zh);assert.ok(r[1].includes(py)&&r[5].includes(meaning),zh);
  assert.ok(search(py).some(x=>x.w.zh===zh&&x.rank<=1),zh+' '+py);
  assert.ok(search(meaning).some(x=>x.w.zh===zh),meaning);
 }
 assert.match(c.mcUsageCard('行'),/银行/);assert.match(c.mcUsageCard('行'),/步行/);
 assert.match(c.mcUsageNote('未').rule,/segundo horizontal/);assert.match(c.mcUsageNote('末').rule,/horizontal superior/);
});

test('inventário linguístico reproduzível, sem declarar revisão integral',()=>{
 const cp=require('node:child_process'),root=path.join(__dirname,'..');
 const actual=JSON.parse(cp.execFileSync(process.execPath,[path.join(root,'scripts/auditoria-linguistica.cjs')],{encoding:'utf8',maxBuffer:8*1024*1024}));
 const documented=JSON.parse(fs.readFileSync(path.join(root,'docs/auditoria-linguistica-inventario.json'),'utf8'));
 assert.deepEqual(actual,documented);
 assert.equal(actual.caracteres.length,8105);
 assert.ok(actual.caracteres.every(r=>r[3].includes('nota_contextual_consultada')||r[3].includes('contexto_pendente')));
 assert.ok(actual.palavras.every(r=>r[4].includes('nota_contextual_consultada')||r[4].includes('contexto_pendente')));
 assert.ok(actual.caracteres.find(r=>r[1]==='重')[3].includes('nota_contextual_consultada'));
 assert.ok(actual.caracteres.find(r=>r[1]==='龘')?.[3].includes('contexto_pendente')||!actual.caracteres.some(r=>r[1]==='龘'));
 assert.ok(actual.summary.sem_pt>0&&actual.summary.pt_referencia>0);
});
test('separa correspondências exatas de semelhantes sem perder nenhuma entrada',()=>{
 const {c,search}=setup();
 const start=html.indexOf('function dicPartition('),end=html.indexOf('function vDicionario(',start);
 vm.runInContext(html.slice(start,end),c);
 for(const q of ['men','shang','mén','上','sufixo de plural']){
  const results=search(q),groups=c.dicPartition(results,q);
  assert.ok(groups.exact.length>0,q);assert.equal(groups.exact.length+groups.related.length,results.length);
  assert.ok(groups.exact.some(x=>x.w.zh===({'men':'们','shang':'上','mén':'门','上':'上','sufixo de plural':'们'}[q])));
  if(q==='men')assert.ok(groups.related.length>groups.exact.length);
 }
 const marked=c.dicPartition(search('mén'),'mén');assert.ok(!marked.exact.some(x=>x.w.zh==='们'));
 assert.match(html,/Correspondências exatas/);assert.match(html,/Ver semelhantes/);
});
test('lote lexical de 01/01: cinco verbetes consultados, fonte e posição preservadas',()=>{
 const {c,search}=setup();
 for (const [zh,term] of [['尚','até o momento'],['晌','meio-dia'],['裳','veste inferior'],['闷','abafado'],['焖','panela tampada']]){
  const r=search(zh).find(x=>x.w.zh===zh);assert.ok(r.w.pt.includes(term),zh);
  assert.equal(c.MC_HANZI_INDEX.chars[c.dicLibraryId(zh)][6],'mmh');
 }
 assert.ok(search('cháng').some(x=>x.w.zh==='裳'&&x.rank===0));
});
test('lote lexical 2: nove registros consultados e origem anterior preservada no relatório',()=>{
 const {c,search}=setup(),rows=JSON.parse(fs.readFileSync(path.join(__dirname,'../docs/revisao-lexical-2027-01-01-lote2.json'),'utf8'));
 assert.equal(rows.length,9);
 for(const r of rows){assert.ok(r.fonte.startsWith('https://zdic.net/hans/'));const a=c.MC_HANZI_INDEX.chars.find(i=>i[0]===r.hanzi);assert.equal(a[1],r.depois_pinyin);assert.equal(a[5],r.depois_pt);assert.equal(a[6],'manual');assert.equal(r.antes[0],r.hanzi);assert.ok(search(r.hanzi).some(x=>x.w.zh===r.hanzi));}
 assert.equal(rows.filter(r=>!r.antes[5]).length,2);
 assert.ok(c.mcUsageNote('干')?.sources.length);
});
