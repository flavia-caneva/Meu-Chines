'use strict';
const {onCall,HttpsError}=require('firebase-functions/v2/https');
const {onSchedule}=require('firebase-functions/v2/scheduler');
const {defineString}=require('firebase-functions/params');
const {initializeApp}=require('firebase-admin/app');
const {getFirestore}=require('firebase-admin/firestore');
const {getMessaging}=require('firebase-admin/messaging');
const {createHash}=require('node:crypto');
const E=require('./engine');
initializeApp();
const db=getFirestore(),devices=db.collection('mcPushDevicesV1');
const vapid=defineString('MC_WEB_VAPID_PUBLIC_KEY');
const opts={region:'us-central1',cors:['https://flavia-caneva.github.io'],maxInstances:3};
const hash=x=>createHash('sha256').update(x).digest('hex');
function requireUser(r){if(!r.auth)throw new HttpsError('unauthenticated','Entre na sua conta.');return r.auth.uid}
function tokenFrom(r){const t=r.data?.token;if(typeof t!=='string'||t.length<40||t.length>4096||!/^[\w:.-]+$/.test(t))throw new HttpsError('invalid-argument','Token inválido');return t}
exports.mcPushConfig=onCall(opts,r=>{requireUser(r);return {vapidKey:vapid.value()}});
exports.mcPushRegister=onCall(opts,async r=>{
 const uid=requireUser(r),token=tokenFrom(r);let prefs;
 try{prefs=E.normalize(r.data.prefs)}catch(e){throw new HttpsError('invalid-argument','Configuração inválida')}
 const ref=devices.doc(hash(token));await db.runTransaction(async tx=>{
  const old=(await tx.get(ref)).data();tx.set(ref,{uid,token,prefs,updatedAt:Date.now(),sent:old?.uid===uid?old.sent||{}:{},lastTest:old?.uid===uid?old.lastTest||0:0});
 });return {enabled:true};
});
exports.mcPushDisable=onCall(opts,async r=>{
 const uid=requireUser(r),ref=devices.doc(hash(tokenFrom(r)));
 await db.runTransaction(async tx=>{const d=(await tx.get(ref)).data();if(d?.uid===uid)tx.delete(ref)});
 return {enabled:false};
});
function message(token,body,tag){return {token,data:{mc:'1',title:'Meu Chinês',body,tag},webpush:{headers:{TTL:'300',Urgency:'normal'}}}}
exports.mcPushTest=onCall(opts,async r=>{
 const uid=requireUser(r),token=tokenFrom(r),ref=devices.doc(hash(token));
 await db.runTransaction(async tx=>{const d=(await tx.get(ref)).data();if(d?.uid!==uid)throw new HttpsError('permission-denied','Dispositivo não cadastrado.');if(Date.now()-(d.lastTest||0)<60000)throw new HttpsError('resource-exhausted','Aguarde um minuto.');tx.update(ref,{lastTest:Date.now()})});
 await getMessaging().send(message(token,'Notificação de teste do Meu Chinês.','mc-test'));return {accepted:true};
});
exports.mcPushSchedule=onSchedule({region:'us-central1',schedule:'*/5 * * * *',timeZone:'UTC',maxInstances:1,timeoutSeconds:180},async()=>{
 const now=new Date();let cursor=null;
 for(;;){
  let query=devices.orderBy('__name__').limit(100);if(cursor)query=query.startAfter(cursor);
  const page=await query.get();if(page.empty)break;
  for(const item of page.docs){
   try{
    const claim=await db.runTransaction(async tx=>{
     const dev=(await tx.get(item.ref)).data();if(!dev||typeof dev.uid!=='string')return null;
     if(now.getTime()-dev.updatedAt>45*86400000){tx.delete(item.ref);return null}
     const prefs=E.normalize(dev.prefs), clock=E.local(now,prefs.zone);
     if(!prefs.days.includes(clock.dow)||E.inQuiet(clock.time,prefs))return null;
     // Avoid reading private study state when no kind could be due.
     if(!E.kinds.some(k=>prefs.types[k]&&(!('weekly'===k)||prefs.weeklyDay===clock.dow)&&dev.sent?.[k]!==clock.day&&clock.time>=prefs.times[k]&&(+clock.time.slice(0,2)*60+ +clock.time.slice(3))-(+prefs.times[k].slice(0,2)*60+ +prefs.times[k].slice(3))<5))return null;
     const snap=await tx.get(db.doc('users/'+dev.uid+'/chines/data'));
     if(!snap.exists)return null;const state=JSON.parse(snap.data().state);if(!state||typeof state!=='object'||Array.isArray(state))return null;
     const result=E.due(state,prefs,now,dev.sent||{});if(!result)return null;
     const sent={...dev.sent};for(const k of result.keys)sent[k]=result.day;
     tx.update(item.ref,{sent});return {token:dev.token,uid:dev.uid,result};
    });
    if(!claim)continue;
    const latest=(await item.ref.get()).data();if(latest?.uid!==claim.uid||latest.token!==claim.token)continue;
    await getMessaging().send(message(claim.token,claim.result.body,claim.result.tag));
   }catch(e){
    if(['messaging/registration-token-not-registered','messaging/invalid-registration-token'].includes(e.code)){
     await db.runTransaction(async tx=>{const d=await tx.get(item.ref);if(d.exists&&d.data().token===item.data().token&&d.data().uid===item.data().uid)tx.delete(item.ref)});
    }else console.warn('Falha no envio de lembrete',e.code||'unknown'); // no tokens, content or UID in logs
   }
  }
  cursor=page.docs.at(-1);if(page.size<100)break;
 }
});
