const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{test}=require('node:test');
const html=fs.readFileSync('index.html','utf8');
require('../orientador-estudos.js');
const data={paperWritingEvents:[{id:'old',char:'人',rating:1,mode:'copia',date:'2026-12-29',due:'2026-12-31',ts:1,technical:{score:6}}],paperChatEvaluations:[{id:'oldchat',char:'人',date:'2026-12-29',criteria:{forma:0}}],escrita:{porChar:{你:{ultima:1}}}};
test('não mostra escrita no papel em Estudos, Boletim, revisão ou fichas',()=>{
 const at=(a,b)=>{const s=html.indexOf(a);const e=html.indexOf(b,s+a.length);assert.ok(s>=0&&e>s);return html.slice(s,e)};
 assert.doesNotMatch(at("vEstudos=function(){if(run&&run.src==='estudos'","vInicio=function()"),/link434\('caderno'|Escrita no papel/);
 assert.doesNotMatch(at("vBoletim=function(){var p=S.provinhas","vProvinha=function()"),/paperStats|Escrita no papel/);
 assert.match(html,/h\.slice\(0,a\)\+h\.slice\(b\)/);
 assert.match(html,/if\(t==='caderno'\|\|t==='treino'\)t='estudos'/);
 assert.match(html,/if\(tab==='caderno'\|\|tab==='treino'\)tab='estudos'/);
 assert.match(html,/fichaTrac=function\(i\)\{return '<button[^;]+Ver ordem dos traços/);
 assert.doesNotMatch(at('function tracAbrir(boxId,char,modo,opts){','box.scrollIntoView'),/Agora eu faço|Preparar folha/);
});
test('a aula retoma a antiga etapa de papel nos exercícios, sem obrigação de escrever',()=>{
 assert.match(html,/if\(k==='paper'\)k='quiz'/);assert.doesNotMatch(html.match(/function stagesHTML\(\).*/)[0],/No papel/);
 assert.match(html.match(/function speakView\(l\).*/)[0],/Próximo: exercícios/);
 assert.doesNotMatch(html.match(/function dayTasks\(n\).*/)[0],/Praticar no papel/);
});
test('histórico anterior não abre nenhuma recomendação de escrita, nem é alterado',()=>{
 const before=JSON.stringify(data),base={kind:'lesson',title:'Próxima aula',stats:[]},ctx={today:'2026-12-31',lessons:[],events:[],wrong:[],remaining:0,completedAll:false};
 assert.equal(global.MCOrientador.analyze(data,ctx,base).kind,'lesson');
 assert.equal(JSON.stringify(data),before);
});
test('projeção não envia caligrafia, mesmo com revisão antiga vencida',()=>{
 const env={window:{}};vm.createContext(env);vm.runInContext(fs.readFileSync('notifications-projection.js','utf8'),env);
 const projection=env.window.mcNotificationProjection;
 const m=projection.build(data,'2026-12-31',4);
 assert.equal(m.paper,undefined);assert.doesNotMatch(JSON.stringify(m),/caligrafia|papel/);
 assert.match(fs.readFileSync('notifications.js','utf8'),/p\.types\.paper=false/);
});
