// Integration test in Chromium with Firebase mocked (no real project credentials/data).
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'));
const appModule='export function initializeApp(){return {}}';
const authModule=`
const state={currentUser:null}; let cb;
function getUser(){let uid=localStorage.getItem('mock-auth');return uid?{uid,email:uid+'@example.invalid'}:null}
export function getAuth(){state.currentUser=getUser();return state}
export function onAuthStateChanged(a,f){cb=f;setTimeout(()=>f(a.currentUser),30)}
export async function signInWithEmailAndPassword(a,email,p){let uid=email.split('@')[0];localStorage.setItem('mock-auth',uid);a.currentUser=getUser();cb(a.currentUser)}
export async function signOut(a){localStorage.removeItem('mock-auth');a.currentUser=null;cb(null)}
export async function sendPasswordResetEmail(){}
`;
const fireModule=`
export function getFirestore(){return {}}
export function doc(db,...p){return p.join('/')}
export function collection(db,...p){return p.join('/')}
export function onSnapshot(){return ()=>{}}
export async function getDoc(ref){let s=localStorage.getItem('mock-cloud:'+ref);return {exists:()=>s!==null,data:()=>JSON.parse(s)}}
export async function setDoc(ref,v){localStorage.setItem('mock-cloud:'+ref,JSON.stringify(v))}
export async function deleteDoc(ref){localStorage.removeItem('mock-cloud:'+ref)}
export async function runTransaction(db,f){let staged=[];const out=await f({get:getDoc,set:(ref,v)=>staged.push([ref,v])});for(const [r,v] of staged)await setDoc(r,v);return out}
`;
(async()=>{
 const server=http.createServer((req,res)=>{if(req.url==='/'||req.url==='/index.html'){res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(html)}else{res.writeHead(404);res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox']});
  const context=await browser.newContext({serviceWorkers:'block'});let errors=[];
  await context.route('**/*',async route=>{const u=route.request().url();if(u.startsWith(url))return route.continue();for(const [name,body] of [['firebase-app.js',appModule],['firebase-auth.js',authModule],['firebase-firestore.js',fireModule]])if(u.endsWith(name))return route.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body});return route.abort()});
  await context.addInitScript(()=>{
   if(localStorage.getItem('mock-seeded'))return;
   localStorage.setItem('mock-seeded','1');
   localStorage.setItem('meuChines',JSON.stringify({done:{legacyOnly:true},known:{历史:true}}));
   localStorage.setItem('meuChinesMapa',JSON.stringify({dia:'2026-12-26',hist:{历史:{etapa:2}}}));
   localStorage.setItem('mock-cloud:users/alice/chines/data',JSON.stringify({state:JSON.stringify({done:{aliceOnly:true},known:{爱:true}})}));
   localStorage.setItem('mock-cloud:users/bob/chines/data',JSON.stringify({state:JSON.stringify({done:{bobOnly:true},known:{你:true}})}));
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.goto(url);await page.waitForFunction(()=>typeof window.fbIn==='function');
  assert.equal(await page.evaluate(()=>mcScope),'guest');
  assert.equal(await page.evaluate(()=>!!S.done.legacyOnly),false);
  await page.evaluate(()=>{S.done.guestOnly=true;save()});
  await page.evaluate(()=>go('config'));
  await page.locator('#fbEmail').fill('alice@example.invalid');await page.locator('#fbPass').fill('mock');
  await page.locator('#fbEntrar').click();
  await page.waitForFunction(()=>mcScope==='uid:alice'&&S.done.aliceOnly);
  assert.equal(await page.evaluate(()=>!!S.done.guestOnly||!!S.done.legacyOnly),false);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('meuChines')).done.legacyOnly),true);
  await page.evaluate(()=>{S.done.aliceNew=true;save();mapaSalvar({dia:hojeStr(),hist:{爱:{etapa:2}}});return recDb().then(db=>{db.close()})});
  await page.evaluate(()=>go('config'));
  await page.locator('button', {hasText:'Sair'}).click();
  await page.waitForFunction(()=>mcScope==='guest'&&S.done.guestOnly);
  assert.equal(await page.evaluate(()=>!!S.done.aliceNew),false);
  await page.evaluate(()=>go('config'));
  await page.locator('#fbEmail').fill('bob@example.invalid');await page.locator('#fbPass').fill('mock');
  await page.locator('#fbEntrar').click();
  await page.waitForFunction(()=>mcScope==='uid:bob'&&S.done.bobOnly);
  assert.equal(await page.evaluate(()=>!!S.done.aliceOnly||!!S.done.aliceNew||!!S.done.guestOnly||!!S.done.legacyOnly),false);
  assert.equal(await page.evaluate(()=>!!mapaEstado().hist['爱']),false);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('meuChines:v1:uid:alice')).done.aliceNew),true);
  // Recovery requires explicit consent; importing legacy is additive and original stays.
  await page.evaluate(()=>go('config'));
  await page.evaluate(()=>window.mcRecoverPrevious('legacy'));
  assert.equal(await page.evaluate(()=>S.done.legacyOnly&&S.done.bobOnly),true);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('meuChines')).done.legacyOnly),true);
  assert.equal(await page.evaluate(()=>!!mapaEstado().hist['历史']),true);
  await page.locator('button', {hasText:'Sair'}).click();
  await page.waitForFunction(()=>mcScope==='guest');
  // Alice returns: cannot claim Bob's recovery source, retains her own progress.
  await page.evaluate(()=>go('config'));
  await page.locator('#fbEmail').fill('alice@example.invalid');await page.locator('#fbPass').fill('mock');await page.locator('#fbEntrar').click();
  await page.waitForFunction(()=>mcScope==='uid:alice'&&S.done.aliceNew);
  await page.evaluate(()=>go('config'));
  await page.evaluate(()=>window.mcRecoverPrevious('legacy'));
  assert.equal(await page.evaluate(()=>!!S.done.legacyOnly),false);
  assert.equal(await page.evaluate(()=>!!mapaEstado().hist['爱']),true);
  assert.deepEqual(errors,[]);
  console.log('PASS: Chromium: visitante / Alice / Bob / retorno / recuperação explícita / dados legados preservados / mapa isolado.');
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
