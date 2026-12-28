// Cloudflare Workers Free + D1. No Firebase credentials or study records.
const ORIGIN='https://flavia-caneva.github.io';
const enc=new TextEncoder(), dec=new TextDecoder();
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));
const bytes=(...a)=>{const b=new Uint8Array(a.reduce((n,x)=>n+x.length,0));let i=0;for(const x of a){b.set(x,i);i+=x.length}return b};
const hash=async s=>b64(await crypto.subtle.digest('SHA-256',enc.encode(s)));
const keyOk=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{43}$/.test(s);
const types=['daily','lesson','review','paper','exam','pending','weekly'];
const timeOk=s=>typeof s==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s);
const dayOk=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s);
const min=t=>+t.slice(0,2)*60+ +t.slice(3);
export function clock(now,zone){const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(x=>[x.type,x.value]));const day=p.year+'-'+p.month+'-'+p.day;return {day,time:p.hour+':'+p.minute,dow:new Date(day+'T12:00:00Z').getUTCDay()}}
export function validate(p,s,projection){
 if(!p||typeof p.zone!=='string'||p.zone.length>80||!Array.isArray(p.days)||p.days.some(d=>!Number.isInteger(d)||d<0||d>6)||!Number.isInteger(p.weeklyDay)||p.weeklyDay<0||p.weeklyDay>6||!timeOk(p.quietStart)||!timeOk(p.quietEnd))throw Error('prefs');
 clock(new Date(),p.zone);
 const prefs={zone:p.zone,days:[...new Set(p.days)],weeklyDay:p.weeklyDay,quietStart:p.quietStart,quietEnd:p.quietEnd,times:{},types:{}};
 for(const k of types){if(!timeOk(p.times?.[k])||typeof p.types?.[k]!=='boolean')throw Error('prefs');prefs.times[k]=p.times[k];prefs.types[k]=p.types[k]}
 const u=new URL(s?.endpoint);if(u.origin!=='https://fcm.googleapis.com'||!u.pathname.startsWith('/fcm/send/')||u.username||u.password||u.search||u.hash||u.href.length>4096)throw Error('endpoint');
 const pub=s.keys?.p256dh,auth=s.keys?.auth;if(typeof pub!=='string'||typeof auth!=='string'||unb64(pub).length!==65||unb64(auth).length!==16||unb64(pub)[0]!==4)throw Error('key');
 const today=clock(new Date(),p.zone).day;if(projection?.day!==today||!projection.content||typeof projection.content!=='object')throw Error('date');
 const content={};for(const k of types){const text=projection.content[k];if(text===undefined)continue;if(typeof text!=='string'||!text.trim()||text.length>220)throw Error('text');content[k]=text}
 return {prefs,subscription:{endpoint:u.href,keys:{p256dh:pub,auth}},projection:{day:today,content}};
}
export function select(d,now){
 const p=d.prefs, t=clock(now,p.zone), m=min(t.time), a=min(p.quietStart),b=min(p.quietEnd);
 if(!p.days.includes(t.dow)||(a!==b&&(a<b?m>=a&&m<b:m>=a||m<b)))return null;
 // When the app has not synced today, never pretend stale activities are unfinished.
 const content=d.projection.day===t.day?d.projection.content:{daily:'Abra o Meu Chinês para consultar sua rotina de estudos atualizada.'};
 const keys=types.filter(k=>p.types[k]&&content[k]&&d.sent[k]!==t.day&&(k!=='weekly'||p.weeklyDay===t.dow)&&m>=min(p.times[k])&&m-min(p.times[k])<10);
 if(!keys.length)return null;
 const visible=keys.filter(k=>k!=='pending'||!keys.includes('daily'));
 return {day:t.day,keys,body:visible.map(k=>content[k]).join(' ').slice(0,400),tag:'mc-'+t.day+'-'+keys.join('-')};
}
async function hkdf(ikm,salt,info,len){const k=await crypto.subtle.importKey('raw',ikm,'HKDF',false,['deriveBits']);return new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},k,len*8))}
export async function encrypt(subscription,payload){
 const receiver=unb64(subscription.keys.p256dh),auth=unb64(subscription.keys.auth), salt=crypto.getRandomValues(new Uint8Array(16));
 const pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
 const pub=new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey));
 const peer=await crypto.subtle.importKey('raw',receiver,{name:'ECDH',namedCurve:'P-256'},false,[]);
 const shared=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:peer},pair.privateKey,256));
 const ikm=await hkdf(shared,auth,bytes(enc.encode('WebPush: info\0'),receiver,pub),32);
 const cek=await hkdf(ikm,salt,enc.encode('Content-Encoding: aes128gcm\0'),16), nonce=await hkdf(ikm,salt,enc.encode('Content-Encoding: nonce\0'),12);
 const cipher=await crypto.subtle.importKey('raw',cek,'AES-GCM',false,['encrypt']);
 const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce},cipher,bytes(enc.encode(JSON.stringify(payload)),Uint8Array.of(2))));
 return bytes(salt,Uint8Array.of(0,0,16,0,65),pub,encrypted);
}
async function vapid(env,endpoint){
 const jwk=JSON.parse(env.VAPID_PRIVATE_JWK);const key=await crypto.subtle.importKey('jwk',jwk,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
 const header=b64(enc.encode(JSON.stringify({typ:'JWT',alg:'ES256'}))),payload=b64(enc.encode(JSON.stringify({aud:new URL(endpoint).origin,exp:Math.floor(Date.now()/1000)+3600,sub:env.VAPID_SUBJECT})));
 const sign=b64(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,enc.encode(header+'.'+payload)));
 return 'vapid t='+header+'.'+payload+'.'+sign+', k='+env.VAPID_PUBLIC_KEY;
}
async function send(env,subscription,payload){
 const body=await encrypt(subscription,payload);
 const response=await fetch(subscription.endpoint,{method:'POST',redirect:'error',headers:{Authorization:await vapid(env,subscription.endpoint),'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream',TTL:'300',Urgency:'normal'},body});
 return response.status;
}
const headers={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'POST,OPTIONS','Access-Control-Allow-Headers':'Content-Type,Authorization','Cache-Control':'no-store','Content-Type':'application/json'};
const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers});
async function requestHandler(req,env){
 if(req.headers.get('Origin')!==ORIGIN)return reply(403,{error:'origin'});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return reply(405,{error:'method'});
 const path=new URL(req.url).pathname;
 if(path==='/config')return reply(200,{publicKey:env.VAPID_PUBLIC_KEY});
 const bearer=req.headers.get('Authorization')?.replace(/^Bearer /,'');if(!keyOk(bearer))return reply(401,{error:'device'});
 if(+(req.headers.get('Content-Length')||0)>16000)return reply(413,{error:'size'});
 let data;try{const raw=await req.text();if(raw.length>16000)return reply(413,{error:'size'});data=JSON.parse(raw)}catch{return reply(400,{error:'json'})}
 const id=await hash(bearer),db=env.DB;
 const old=await db.prepare('SELECT * FROM devices WHERE id=?').bind(id).first();
 if(path==='/disable'){if(old)await db.prepare('DELETE FROM devices WHERE id=?').bind(id).run();return reply(200,{ok:true})}
 if(path==='/test'){
  if(!old)return reply(404,{error:'device'});
  const r=await db.prepare('UPDATE devices SET last_test=? WHERE id=? AND last_test<?').bind(Date.now(),id,Date.now()-60000).run();
  if(!r.meta.changes)return reply(429,{error:'wait'});
  const code=await send(env,JSON.parse(old.subscription),{mc:1,body:'Notificação de teste do Meu Chinês.',tag:'mc-test'});
  return reply(code>=200&&code<300?200:502,{ok:code>=200&&code<300});
 }
 if(path!=='/register')return reply(404,{error:'path'});
 const now=Date.now();if(old&&now-old.updated<1000)return reply(429,{error:'wait'});
 // New devices need a high-entropy private invitation; no Firebase passwords or tokens.
 if(!old&&(!keyOk(data.invite)||await hash(data.invite)!==env.INVITE_HASH))return reply(403,{error:'invite'});
 let v;try{v=validate(data.prefs,data.subscription,data.projection)}catch{return reply(400,{error:'config'})}
 const endpointHash=await hash(v.subscription.endpoint);
 // An existing subscription can belong to an isolated QA registration from this browser.
 // A private invitation plus the identical subscription's encryption keys is required, and
 // only an inactive QA registration (never a real schedule) can be migrated.
 const collision=await db.prepare('SELECT * FROM devices WHERE endpoint_hash=? AND id<>?').bind(endpointHash,id).first();
 if(collision){
  let qa=false,same=false;
  try{const p=JSON.parse(collision.prefs),sub=JSON.parse(collision.subscription);qa=Array.isArray(p.days)&&p.days.length===0&&types.every(k=>p.types?.[k]===false);same=sub.endpoint===v.subscription.endpoint&&sub.keys.p256dh===v.subscription.keys.p256dh&&sub.keys.auth===v.subscription.keys.auth}catch{}
  if(!old&&qa&&same&&v.prefs.days.length>0){
   const move=await db.prepare('UPDATE devices SET id=?,prefs=?,projection=?,updated=?,revision=revision+1,last_test=0 WHERE id=? AND revision=? AND endpoint_hash=?').bind(id,JSON.stringify(v.prefs),JSON.stringify(v.projection),now,collision.id,collision.revision,endpointHash).run();
   if(move.meta.changes)return reply(200,{ok:true});
  }
  return reply(409,{error:'endpoint_conflict'});
 }
 const r=await db.prepare(`INSERT INTO devices(id,endpoint_hash,subscription,prefs,projection,sent,updated,revision,last_test)
 SELECT ?,?,?,?,?,?, ?,1,0 WHERE EXISTS(SELECT 1 FROM devices WHERE id=?) OR (SELECT count(*) FROM devices)<10
 ON CONFLICT(id) DO UPDATE SET subscription=excluded.subscription,endpoint_hash=excluded.endpoint_hash,prefs=excluded.prefs,projection=excluded.projection,updated=excluded.updated,revision=revision+1 WHERE updated<=excluded.updated`)
 .bind(id,endpointHash,JSON.stringify(v.subscription),JSON.stringify(v.prefs),JSON.stringify(v.projection),'{}',now,id).run();
 return reply(r.meta.changes?200:409,r.meta.changes?{ok:true}:{error:'limit'});
}
async function scheduled(env,now){
 const db=env.DB;
 await db.prepare('DELETE FROM devices WHERE updated<?').bind(now.getTime()-45*86400000).run();
 const all=await db.prepare('SELECT * FROM devices LIMIT 10').all();
 for(const row of all.results){
  try{
   const d={prefs:JSON.parse(row.prefs),projection:JSON.parse(row.projection),sent:JSON.parse(row.sent)},job=select(d,now);
   if(!job)continue;for(const k of job.keys)d.sent[k]=job.day;
   // Compare-and-swap prevents overlapping cron runs and stale snapshots from claiming.
   const claim=await db.prepare('UPDATE devices SET sent=?,revision=revision+1 WHERE id=? AND revision=?').bind(JSON.stringify(d.sent),row.id,row.revision).run();
   if(!claim.meta.changes)continue;
   const latest=await db.prepare('SELECT revision FROM devices WHERE id=?').bind(row.id).first();
   if(latest?.revision!==row.revision+1)continue;
   const code=await send(env,JSON.parse(row.subscription),{mc:1,body:job.body,tag:job.tag});
   if(code===404||code===410)await db.prepare('DELETE FROM devices WHERE id=? AND revision=?').bind(row.id,row.revision+1).run();
  }catch{console.warn('Lembrete não enviado');}
 }
}
export default {async fetch(req,env){try{return await requestHandler(req,env)}catch(e){const reason=/UNIQUE constraint/i.test(String(e?.message))?'unique_constraint':/D1/i.test(String(e?.message))?'database':'unexpected';console.error('notification request failed',reason);return reply(reason==='unique_constraint'?409:500,{error:reason==='unique_constraint'?'endpoint_conflict':'server'})}},scheduled(event,env,ctx){ctx.waitUntil(scheduled(env,new Date(event.scheduledTime)))}};
