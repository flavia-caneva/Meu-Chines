// Inventário reproduzível do conteúdo, sem executar o aplicativo ou acessar progresso.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const data=name=>JSON.parse(html.match(new RegExp('^var '+name+'=(.*);$','m'))[1]);
const index=data('MC_HANZI_INDEX'),notes=data('MC_USAGE_NOTES');
const initial=data('DATA');initial.words.push(...data('HSK456').map(a=>({zh:a[0],pinyin:a[1],pt:a[2],hsk:a[3]})),...data('COMPLEMENTOS_DIDATICOS'));
const course=data('mcCurriculumExtension').concat(data('mcAdvancedCourse'));initial.lessons.push(...course.map(a=>({palavras:a[6]})));
const c=vm.createContext({DATA:initial,MC_DIC_CHARS:data('MC_DIC_CHARS'),MC_HANZI_INDEX:index,window:{},query:'',filterHsk:'todos',hskAberto:()=>true});
function run(a,b){const start=html.indexOf(a),end=html.indexOf(b,start);if(start<0||end<0)throw Error('Trecho não encontrado: '+a);vm.runInContext(html.slice(start,end),c)}
vm.runInContext(html.match(/^function strip\(s\).*$/m)[0],c);
run('function mcRegisterBridgeWords(','mcRegisterBridgeWords(DATA.words');c.mcRegisterBridgeWords(initial.words,course);
run('function mcRegisterDictionaryExtras(','mcRegisterDictionaryExtras(DATA.words');c.mcRegisterDictionaryExtras(initial.words,initial.lessons);
const hasNote=zh=>Object.prototype.hasOwnProperty.call(notes,zh);
function groups(rows,key){const m=new Map();for(const item of rows){const k=key(item);if(!k)continue;const a=m.get(k)||[];a.push(item);m.set(k,a)}return [...m].filter(([,items])=>items.length>1)}
const sameDef=groups(index.chars,r=>String(r[5]||'').trim().toLowerCase());
const duplicateChar=new Set(sameDef.flatMap(([,a])=>a.map(r=>r[0])));
const duplicateWords=groups(initial.words,w=>w.zh&&w.pinyin&&w.pt?JSON.stringify([w.zh,w.pinyin,w.pt]):'');
const duplicateWordKeys=new Set(duplicateWords.map(([k])=>k));
const chars=index.chars.map((r,i)=>[i,r[0],r[1],[
 !r[5]?'sem_pt':null,r[5]&&r[6]&&!['manual','curso'].includes(r[6])?'pt_referencia':null,
 String(r[1]).includes('/')?'multiplas_leituras':null,duplicateChar.has(r[0])?'traducao_identica':null,
 !r[2]?'sem_radical':null,!r[3]?'sem_contagem_tracos':null,
 hasNote(r[0])?'nota_contextual_consultada':'contexto_pendente'
].filter(Boolean)]);
const words=initial.words.map((w,i)=>[i,w.zh,w.pinyin,w.hsk||0,[
 !w.zh||!w.pinyin||!w.pt?'campo_ausente':null,duplicateWordKeys.has(JSON.stringify([w.zh,w.pinyin,w.pt]))?'verbete_duplicado_exato':null,
 hasNote(w.zh)?'nota_contextual_consultada':'contexto_pendente'
].filter(Boolean)]);
const count=(arr,flag)=>arr.filter(r=>r.at(-1).includes(flag)).length;
const summary={caracteres:chars.length,radicais:index.radicals.length,palavras:words.length,notas_contextuais:Object.keys(notes).length,
 caracteres_com_nota:count(chars,'nota_contextual_consultada'),palavras_com_nota:count(words,'nota_contextual_consultada'),
 grupos_traducao_identica:sameDef.length,caracteres_traducao_identica:duplicateChar.size,multiplas_leituras:count(chars,'multiplas_leituras'),
 sem_pt:count(chars,'sem_pt'),pt_referencia:count(chars,'pt_referencia'),sem_radical:count(chars,'sem_radical'),sem_contagem_tracos:count(chars,'sem_contagem_tracos'),
 palavras_campo_ausente:count(words,'campo_ausente'),grupos_verbetes_duplicados:duplicateWords.length,palavras_duplicadas:count(words,'verbete_duplicado_exato')};
const result={schema:1,notas:'Inventário estrutural, não validação linguística integral. Nota contextual consultada significa somente que foi produzida uma nota com fontes; não valida todas as acepções, etimologia, traços ou áudio. Duplicidade é candidata a análise, não exclusão.',summary,campos_caracteres:['indice','hanzi','pinyin','flags'],campos_palavras:['indice','hanzi','pinyin','hsk','flags'],fontes_notas:Object.fromEntries(Object.entries(notes).map(([k,n])=>[k,n.sources])),caracteres:chars,palavras:words,grupos_traducao_identica:sameDef.map(([k,a])=>[k,a.map(r=>r[0])])};
console.log(JSON.stringify(result));
