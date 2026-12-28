const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {webcrypto}=require('node:crypto');
const source=name=>fs.readFileSync(name,'utf8');
const day='2026-12-27';
test('projeção realmente carregada pelo app respeita progresso concluído',()=>{
 const window={};vm.runInNewContext(source('notifications-projection.js'),{window,Intl,Date});
 const build=window.mcNotificationProjection.build;
 const done={tons:true};
 let r=build({done},day,0);
 assert.match(r.lesson,/Saudações/);assert.match(r.daily,/aula/);
 const state={done,cursoEventos:['review','lesson','listen','tones','paper'].map((key,i)=>({id:String(i),kind:'task',day,key,value:true,ts:1})),paperWritingEvents:[{char:'你',rating:1,ts:1,due:day},{char:'你',rating:3,ts:2,due:'2026-12-30',date:day}],provinhas:[{tipo:'mensal',data:day,nota:9}]};
 r=build(state,day,0);
 for(const k of ['daily','lesson','review','paper','pending','exam'])assert.equal(r[k],undefined,k);
 assert.match(r.weekly,/7 dias/);
});
test('cliente registra somente projeção, não o estado ou credenciais Firebase; desativa local antes de excluir',async()=>{
 const calls=[],storage=new Map(),invite={value:'A'.repeat(43)},state={private:'NÃO ENVIAR'},key='mcPushToken:v1:uid:teste';
 const sub={toJSON:()=>({endpoint:'https://fcm.googleapis.com/fcm/send/test',keys:{p256dh:'public',auth:'auth'}}),unsubscribe:async()=>{calls.push('unsubscribe')}};
 const window={MC_FREE_PUSH_URL:'https://worker.example.workers.dev',mcScopedKey:k=>k+':v1:uid:teste',S:state,mcNotificationProjection:{local:()=>({day,dow:0}),build:s=>{assert.equal(s,state);return {daily:'Aula hoje.'}}},PushManager:true};
 const ctx={window,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},navigator:{serviceWorker:{ready:Promise.resolve({pushManager:{getSubscription:async()=>sub}})}},Notification:{permission:'granted'},document:{getElementById:()=>invite},crypto:webcrypto,btoa,atob,Uint8Array,Date,fetch:async(url,opt)=>{calls.push({path:new URL(url).pathname,headers:opt.headers,body:JSON.parse(opt.body)});return {ok:true,json:async()=>({publicKey:'AA'})}}};
 vm.runInNewContext(source('notifications-free-client.js'),ctx);
 await window.mcPushFree('enable',{zone:'America/Sao_Paulo'},()=>true);
 assert.ok(storage.has(key));const sent=calls.find(x=>x.path==='/register');
 assert.deepEqual(Object.keys(sent.body).sort(),['invite','prefs','projection','subscription']);
 assert.equal(sent.body.projection.content.daily,'Aula hoje.');assert.doesNotMatch(JSON.stringify(sent),/NÃO ENVIAR|uid:teste/);assert.equal(invite.value,'');
 await window.mcPushFree('disable',null,()=>true);
 assert.equal(calls.at(-2),'unsubscribe');assert.equal(calls.at(-1).path,'/disable');assert.equal(storage.has(key),false);
 await assert.rejects(window.mcPushFree('enable',{},()=>false),/Entre na sua conta/);
});
test('QA e outras navegações não substituem o cache offline do app',()=>{
 const events={};const self={location:{href:'https://example.test/Meu-Chines/sw.js',origin:'https://example.test'},addEventListener:(k,cb)=>events[k]=cb};
 vm.runInNewContext(source('sw.js'),{self,URL});
 for(const path of ['/Meu-Chines/qa-notificacoes/','/Meu-Chines/qa-notificacoes/sw.js','/Outro-App/']) {
 let intercepted=false;events.fetch({request:{url:'https://example.test'+path,mode:'navigate',method:'GET'},respondWith:()=>intercepted=true});assert.equal(intercepted,false,path)
 }
});
