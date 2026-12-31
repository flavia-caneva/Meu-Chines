const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
test('25 aulas adicionais, 15 avançadas com materiais e identificadores únicos',()=>{
 const lessons=JSON.parse(html.match(/^var mcCurriculumExtension=(.*);$/m)[1]).concat(JSON.parse(html.match(/^var mcAdvancedCourse=(.*);$/m)[1]));assert.equal(lessons.length,25);for(const n of [7,8,9])assert.equal(lessons.filter(a=>a[1]===n).length,5);assert.equal(new Set(lessons.map(a=>a[0])).size,25);for(const n of [8,9])assert.equal(new Set(lessons.filter(a=>a[1]===n).map(a=>a[11][0])).size,5);
 for(const a of lessons){assert.equal(a.length,a[1]>=8?12:11);assert.ok(a[1]>=1&&a[1]<=9);assert.ok(a[6].length>=4);assert.ok(a[7].length>=(a[1]>=8?1:2));assert.ok(a[8].length>=2);assert.ok(a[10].length===2);for(const p of a[6]){assert.equal(p.length,3);assert.match(p[1],/[\u3400-\u9fff]/);assert.ok(p[0]&&p[2])}}
});
function setup(fail=false){
 let writes=0;let cloud=0;const c=vm.createContext({S:{done:{tons:true},known:{你:true}},window:{fbSave(){cloud++},render(){}},document:{activeElement:null},hojeStr:()=> '2026-12-26',mcStateBlocked:false,mcSwitching:false,mcWriteState(){if(fail)throw Error('full');writes++},esc:x=>String(x).replaceAll('<','&lt;').replaceAll('>','&gt;')});
 vm.runInContext(html.slice(html.indexOf('function mcPaperChatRecord('),html.indexOf('function paperPracticeHistory()')),c);
 return {c,get writes(){return writes},get cloud(){return cloud}};
}
const record={id:'paperchat-example123',date:'2026-12-26',char:'你',mode:'nao_informado',evidence:'foto',criteria:{forma:2,proporcao:1,posicao:2,tracos:null,legibilidade:1},observation:'<img> Corrigir'};
test('registros antigos preservam critérios observáveis e foto não comprova ordem',()=>{const {c}=setup();const r=c.mcPaperChatRecord(record,'2026-12-26');assert.equal(c.mcPaperChatScore(r).score,7.5);assert.equal(c.mcPaperChatScore(r).observed,4);assert.throws(()=>c.mcPaperChatRecord({...record,criteria:{...record.criteria,tracos:2}},'2026-12-26'));assert.throws(()=>c.mcPaperChatRecord({...record,criteria:{forma:2,proporcao:null,posicao:null,tracos:null,legibilidade:1}},'2026-12-26'));assert.throws(()=>c.mcPaperChatRecord({...record,date:'2026-02-30'},'2026-12-26'));assert.throws(()=>c.mcPaperChatRecord({...record,char:'你们'},'2026-12-26'));});
test('download idempotente de histórico anterior sem exibir avaliação e progresso intacto',()=>{const e=setup();const c=e.c;assert.equal(c.window.mcPaperChatMergeRemote([JSON.stringify(record),JSON.stringify(record),'not json']),true);assert.equal(c.window.mcPaperChatMergeRemote([JSON.stringify(record)]),false);assert.equal(c.S.paperChatEvaluations.length,1);assert.equal(c.S.done.tons,true);assert.equal(c.S.known.你,true);assert.equal(e.writes,1);assert.equal(e.cloud,1);assert.equal(c.S.paperChatEvaluations[0].observation,record.observation);assert.equal(typeof c.mcPaperChatHistory,'undefined');});
test('conta bloqueada ou falha local não altera estado',()=>{const e=setup(true);assert.equal(e.c.window.mcPaperChatMergeRemote([JSON.stringify(record)]),false);assert.equal(e.c.S.paperChatEvaluations,undefined);assert.equal(e.cloud,0);const b=setup();b.c.mcSwitching=true;assert.equal(b.c.window.mcPaperChatMergeRemote([JSON.stringify(record)]),false);assert.equal(b.cloud,0);});
test('ponte avançada inclui palavras reais, não reclassifica níveis existentes nem duplica em nova execução',()=>{
 const course=JSON.parse(html.match(/^var mcCurriculumExtension=(.*);$/m)[1]).concat(JSON.parse(html.match(/^var mcAdvancedCourse=(.*);$/m)[1]));
 const words=[{zh:'观点',pinyin:'guāndiǎn',pt:'opinião',hsk:5,tema:'Existente'},{zh:'你',pinyin:'nǐ',pt:'você',hsk:1}];
 const c=vm.createContext({strip:s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s/g,'')});
 vm.runInContext(html.slice(html.indexOf('function mcRegisterBridgeWords('),html.indexOf('mcRegisterBridgeWords(DATA.words')),c);
 c.mcRegisterBridgeWords(words,course);assert.equal(words.filter(w=>w.mcBridge).length,new Set(course.filter(a=>a[1]>=7).flatMap(a=>a[6].map(w=>w[1]))).size);assert.equal(words[0].hsk,5);assert.equal(words[0].pt,'opinião');assert.equal(words[1].hsk,1);assert.ok(words.filter(w=>w.hsk===7).length>=60);
 c.mcRegisterBridgeWords(words,course);assert.equal(words.filter(w=>w.mcBridge).length,new Set(course.filter(a=>a[1]>=7).flatMap(a=>a[6].map(w=>w[1]))).size);assert.equal(words.length,words.filter(w=>w.mcBridge).length+1);
});
test('notas de provas são filtradas por mês sem alterar o histórico',()=>{
 const c=vm.createContext({});vm.runInContext(html.slice(html.indexOf('function mcExamHistoryRows('),html.indexOf('function mcExamCalendarHistory(')),c);
 const rows=[{data:'2026-11-01',nota:7,tentativa:1},{data:'2026-11-02',nota:8,tentativa:2},{data:'2026-12-03',nota:9}];
 const result=c.mcExamHistoryRows(rows,'2026-11');assert.equal(result.length,2);assert.equal(result[0].nota,8);assert.equal(rows[0].nota,7);
});
