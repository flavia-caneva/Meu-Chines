const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const root=html.indexOf('/* 4.34 — navegação do curso;');
function slice(a,b){const i=html.indexOf(a,root),j=html.indexOf(b,i);assert.ok(i>=root&&j>i);return html.slice(i,j)}
test('Biblioteca exibe apenas os cinco recursos mantidos',()=>{
 const c=vm.createContext({esc:String,window:{}});
 vm.runInContext(slice('function link434(to,title,sub,icon)','function fold434('),c);
 vm.runInContext(slice('vMais=function(){','function config434('),c);
 const result=c.vMais();
 assert.equal(typeof c.window.mcLibraryLink,'function');
 assert.match(c.window.mcLibraryLink('mapa','Hanzi','Padrões','字'),/mapaModoIr/);
 for(const label of ['Gramática e construção de frases','Dicas e anotações','Hanzi — Estrutura e Lógica','Pronúncia e tons','Palavras e caracteres'])assert.ok(result.includes(label),label);
 for(const label of ['Vídeos salvos','Doramas','Compras e trabalho','Materiais complementares'])assert.ok(!result.includes(label),label);
 assert.equal((result.match(/class="mc-list-link"/g)||[]).length,5);
});
test('atalhos antigos retornam à biblioteca sem alterar dados salvos',()=>{
 const state={videos:[{id:'123',titulo:'Meu vídeo'}],videosApagados:[],known:{你:true},fav:{也:true},done:{aula1:true}};
 const c=vm.createContext({tab:'inicio',window:{scrollTo(){}},goAntes(t){c.tab=t},render(){},S:state});
 const before=JSON.stringify(state);
 vm.runInContext(slice('var biblioteca=','TABS_MAIS=biblioteca;'),c);
 for(const t of ['videos','situacoes','dorama','kit']){c.go(t);assert.equal(c.tab,'mais');assert.equal(JSON.stringify(state),before)}
 for(const t of ['estudos','dicionario','regrinhas','dicas','mapa']){c.go(t);assert.equal(c.tab,t)}
 assert.match(slice('render=function(){','window.__mc434='),/if\(bibliotecaRetirados.includes\(tab\)\)tab='mais'/);
 assert.doesNotMatch(html,/link434\('(videos|dorama|kit|situacoes)'/);
 assert.match(html,/function vVideos\(\)/);assert.match(html,/function vDorama\(\)/);assert.match(html,/function vKit\(\)/);
});
