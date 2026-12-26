const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function setup(fail=false){
 let writes=0,cloud=0,spoken=[];
 const c=vm.createContext({S:{done:{tons:true},known:{你:true},conversationEvents:[{id:'old',version:0}]},window:{scrollTo(){},fbSave(){cloud++}},render(){},markDay(){},speak:t=>spoken.push(t),hojeStr:()=> '2026-12-26',mcWriteState(){if(fail)throw Error('full');writes++}});
 vm.runInContext(html.slice(html.indexOf('var MC_CONV='),html.indexOf('var paperOldCaderno=')),c);return {c,spoken,get writes(){return writes},get cloud(){return cloud}};
}
test('seis cenários com 18 turnos e modelos completos',()=>{
 const {c}=setup();assert.equal(c.MC_CONV.length,6);assert.equal(new Set(c.MC_CONV.map(x=>x.id)).size,6);
 assert.equal(c.MC_CONV.flatMap(x=>x.turns).length,18);
 for(const sc of c.MC_CONV)for(const t of sc.turns){assert.equal(t.length,8);assert.ok(t.every(x=>typeof x==='string'&&x.length>0));assert.match(t[0],/[\u3400-\u9fff]/);assert.match(t[4],/[\u3400-\u9fff]/)}
});
test('modelo só é reproduzido após revelação, classificação manual e gravação separada',()=>{
 const e=setup(),c=e.c;c.window.mcConvStart(0);c.window.mcConvListen(true);
 assert.equal(e.spoken[0],c.MC_CONV[0].turns[0][0]);c.window.mcConvRate(2);assert.equal(c.mcConvRun.i,0);
 for(const r of [2,1,0]){c.window.mcConvReveal();c.window.mcConvListen(true);c.window.mcConvRate(r)}
 assert.equal(c.mcConvLast.saved,true);assert.deepEqual(JSON.parse(JSON.stringify(c.S.done)),{tons:true});assert.equal(c.S.conversationEvents.length,2);assert.equal(e.writes,1);assert.equal(e.cloud,1);
 assert.deepEqual(JSON.parse(JSON.stringify(c.mcConvSummary(c.mcConvLast.record.ratings))),{independent:1,assisted:1,retry:1});
});
test('falha de gravação não envia sessão nem altera o progresso',()=>{
 const e=setup(true),c=e.c;c.window.mcConvStart(1);for(let i=0;i<3;i++){c.window.mcConvReveal();c.window.mcConvRate(2)}
 assert.equal(c.mcConvLast.saved,false);assert.equal(c.S.conversationEvents.length,1);assert.equal(e.cloud,0);
});
test('revisão do léxico preserva contagem, caracteres, pinyin e níveis',()=>{
 const line=html.match(/var HSK456=(\[.*?\]);/s);assert.ok(line);const data=JSON.parse(line[1]);assert.equal(data.length,4386);
 for(const [zh,pt] of [['腹泻','diarreia; ter diarreia'],['零钱','troco; dinheiro miúdo'],['想念','sentir saudade; lembrar com afeto'],['雪上加霜','agravar uma situação já ruim; uma dificuldade se soma a outra'],['紧张','nervoso; tenso; apertado (prazo ou situação)']]){
  const row=data.find(x=>x[0]===zh);assert.ok(row);assert.equal(row[2],pt);assert.ok(row[1]);assert.ok(row[3]>=4&&row[3]<=6)
 }
 for(const row of data)assert.ok(row.length===4&&row.slice(0,3).every(x=>typeof x==='string'&&x.trim()));
 for(const old of ['keyed up','transeunte-by','well-off','abbr. to','tiro da câmera'])assert.ok(!data.some(x=>x[2].includes(old)));
});
