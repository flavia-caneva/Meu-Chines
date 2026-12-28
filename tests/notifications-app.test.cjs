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
 await window.mcPushFree('enable',{zone:'America/Sao_Paulo',activationInvite:invite.value},()=>true);
 assert.ok(storage.has(key));const sent=calls.find(x=>x.path==='/register');
 assert.deepEqual(Object.keys(sent.body).sort(),['invite','prefs','projection','subscription']);
 assert.equal(sent.body.projection.content.daily,'Aula hoje.');assert.equal(sent.body.invite,'A'.repeat(43));assert.equal(sent.body.prefs.activationInvite,undefined);assert.doesNotMatch(JSON.stringify(sent),/NÃO ENVIAR|uid:teste/);assert.equal(invite.value,'');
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
test('ativação preserva código e confirmação quando formulário é redesenhado durante permissão',async()=>{
 const data=new Map(),scope='mcPushPreferences:v1:uid:teste';
 const status1={textContent:''},status2={textContent:''},invite={value:'Z'.repeat(43)};
 const prefs={daily:'07:00',lesson:'19:30',review:'12:00',paper:'20:00',exam:'09:00',pending:'21:00',weekly:'18:00'};
 const panel={open:true,querySelectorAll:s=>s==='button'?[]:[{dataset:{day:'1'}}],querySelector:s=>s.startsWith('[data-type')?{checked:true}:s.startsWith('[data-time')?{value:prefs[s.match(/"([^"]+)"/)[1]]}:s==='#mcPushWeekly'?{value:'0'}:s==='#mcPushQuietStart'?{value:'22:00'}:{value:'07:00'}};
 const elements={mcPushPanel:panel,mcPushInvite:invite,mcPushStatus:status1,mcPushActionStatus:status2};
 let cloudPrefs,htmlDuring,resolvePermission;const Notification={permission:'granted',requestPermission:()=>new Promise(r=>resolvePermission=r)};
 const window={Notification,__fbUserEmail:'signed-in',mcScopedKey:k=>k+':v1:uid:teste',mcPushCloud:async(a,p)=>{assert.equal(a,'enable');cloudPrefs=p;htmlDuring=window.mcPushPanel()}};
 const document={getElementById:id=>elements[id]};
 vm.runInNewContext(source('notifications.js'),{window,document,Notification,navigator:{serviceWorker:{}},Intl,structuredClone,localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}});
 const job=window.mcPushEnable();invite.value='';resolvePermission('granted');await job;
 assert.equal(cloudPrefs.activationInvite,'Z'.repeat(43));assert.match(htmlDuring,/id="mcPushPanel" open/);assert.match(htmlDuring,/Ativar \/ salvar/);assert.doesNotMatch(htmlDuring,/Z{43}/);
 assert.equal(status2.textContent,'Notificações ativadas neste aparelho.');assert.match(window.mcPushPanel(),/Notificações ativadas neste aparelho/);
 const saved=JSON.parse(data.get(scope));assert.equal(saved.enabled,true);assert.equal(saved.prefs.activationInvite,undefined);
});

test('renova inscrição local em conflito só na ativação explícita, sem apagar conta alheia',async()=>{
 const calls=[],storage=new Map(),mk=endpoint=>({toJSON:()=>({endpoint}),unsubscribe:async()=>{calls.push('unsubscribe');return true}});
 const old=mk('old'),fresh=mk('fresh'),invite='A'.repeat(43);
 const window={MC_FREE_PUSH_URL:'https://worker.example.workers.dev',mcScopedKey:k=>k,S:{},mcNotificationProjection:{local:()=>({day,dow:0}),build:()=>({daily:'Aula.'})},PushManager:true};
 const ctx={window,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},navigator:{serviceWorker:{ready:Promise.resolve({scope:'https://example.test/Meu-Chines/',pushManager:{getSubscription:async()=>old,subscribe:async()=>{calls.push('subscribe');return fresh}}})}},location:{href:'https://example.test/Meu-Chines/'},URL,Notification:{permission:'granted'},document:{getElementById:()=>null},crypto:webcrypto,btoa,atob,Uint8Array,Date,fetch:async(url,opt)=>{const path=new URL(url).pathname,body=JSON.parse(opt.body);calls.push(path);const conflict=path==='/register'&&body.subscription.endpoint==='old';return {ok:!conflict,status:conflict?409:200,json:async()=>conflict?{error:'endpoint_conflict'}:{publicKey:'AA'}}}};
 vm.runInNewContext(source('notifications-free-client.js'),ctx);
 await assert.rejects(window.mcPushFree('enable',{zone:'America/Sao_Paulo'},()=>true),/N10/);
 assert.equal(calls.includes('unsubscribe'),false);
 await window.mcPushFree('enable',{zone:'America/Sao_Paulo',activationInvite:invite},()=>true);
 assert.deepEqual(calls.slice(-5),['/config','/register','unsubscribe','subscribe','/register']);
 assert.equal(calls.includes('/disable'),false);
});
