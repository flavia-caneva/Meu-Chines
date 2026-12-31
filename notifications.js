(function(){
'use strict';
const types={daily:'Resumo diário',lesson:'Aula',review:'Revisão espaçada',exam:'Provas',pending:'Pendências',weekly:'Resumo semanal'};
const defaults={days:[0,1,2,3,4,5,6],zone:'America/Sao_Paulo',quietStart:'22:00',quietEnd:'07:00',weeklyDay:0,times:{daily:'07:00',lesson:'19:30',review:'12:00',paper:'20:00',exam:'09:00',pending:'21:00',weekly:'18:00'},types:{daily:true,lesson:true,review:true,paper:false,exam:true,pending:false,weekly:true}};
const key=()=>window.mcScopedKey('mcPushPreferences');
const read=()=>{try{return JSON.parse(localStorage.getItem(key()))||null}catch(e){return null}};
const pref=()=>{const p=structuredClone(read()?.prefs||defaults);p.types.paper=false;return p};
const escape=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
let busy=false,lastStatus='',statusScope='';
function status(t){lastStatus=t;statusScope=key();for(const id of ['mcPushStatus','mcPushActionStatus']){const el=document.getElementById(id);if(el)el.textContent=t}}
function setBusy(v){busy=v;const root=document.getElementById('mcPushPanel');if(root)root.querySelectorAll('button').forEach(b=>b.disabled=v)}
window.mcPushPanel=function(){
 const old=document.getElementById('mcPushPanel'),open=!!old?.open||busy;
 let p=pref();if(old?.open)try{p=collect()}catch(_){}
 const record=read(),allowed=typeof Notification!=='undefined'&&Notification.permission==='granted';
 const message=statusScope===key()&&lastStatus?lastStatus:record?.enabled&&allowed?'Ativadas neste aparelho (última configuração salva).':'Desativadas neste aparelho.';
 const disabled=busy?' disabled':'';
 return '<details class="card curso-group" id="mcPushPanel"'+(open?' open':'')+'><summary>Notificações de estudo</summary><div class="mc-nested"><p class="mu">Lembretes conforme o progresso sincronizado neste aparelho. O servidor gratuito recebe apenas os avisos do dia e os horários, sem acesso ao Firebase. Se não sincronizar hoje, recebe apenas um aviso geral.</p><p role="status" id="mcPushStatus">'+escape(message)+'</p><div class="row">'+[0,1,2,3,4,5,6].map(d=>'<label><input style="width:auto" type="checkbox" data-day="'+d+'" '+(p.days.includes(d)?'checked':'')+'> '+['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][d]+'</label>').join('')+'</div>'+Object.entries(types).map(([k,name])=>'<div class="row"><label style="flex:1"><input style="width:auto" type="checkbox" data-type="'+k+'" '+(p.types[k]?'checked':'')+'> '+name+'</label><input aria-label="Horário de '+name+'" style="width:auto" type="time" data-time="'+k+'" value="'+escape(p.times[k])+'"></div>').join('')+'<label>Dia do resumo semanal<select id="mcPushWeekly">'+[0,1,2,3,4,5,6].map(d=>'<option value="'+d+'" '+(p.weeklyDay===d?'selected':'')+'>'+['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'][d]+'</option>').join('')+'</select></label><div class="row"><label>Silêncio a partir de<input id="mcPushQuietStart" type="time" value="'+escape(p.quietStart)+'"></label><label>Até<input id="mcPushQuietEnd" type="time" value="'+escape(p.quietEnd)+'"></label></div><p class="mu">Fuso horário do dispositivo. Horários iguais desativam o silêncio. Não recebe lembretes quando o dia está desmarcado.</p><label>Código de ativação (primeira vez ou após expirar)<input id="mcPushInvite" type="password" autocomplete="off" placeholder="Código privado de ativação"></label><div class="row"><button type="button" onclick="mcPushEnable()"'+disabled+'>Ativar / salvar</button><button class="s" type="button" onclick="mcPushTest()"'+disabled+'>Enviar teste</button><button class="ghost" type="button" onclick="mcPushDisable()"'+disabled+'>Desativar</button></div><p role="status" aria-live="polite" id="mcPushActionStatus">'+escape(message)+'</p><p class="mu">Notificações · atualização 82</p></div></details>';
};
function collect(){
 const root=document.getElementById('mcPushPanel'),p=structuredClone(defaults);
 p.zone=Intl.DateTimeFormat().resolvedOptions().timeZone||defaults.zone;
 p.days=[...root.querySelectorAll('[data-day]:checked')].map(e=>Number(e.dataset.day));
 for(const key of Object.keys(types)){p.types[key]=root.querySelector('[data-type="'+key+'"]').checked;p.times[key]=root.querySelector('[data-time="'+key+'"]').value}
 p.weeklyDay=+root.querySelector('#mcPushWeekly').value;p.quietStart=root.querySelector('#mcPushQuietStart').value;p.quietEnd=root.querySelector('#mcPushQuietEnd').value;
 if(!p.days.length||!Object.values(p.types).some(Boolean)||!p.quietStart||!p.quietEnd||Object.values(p.times).some(t=>!t))throw Error('Selecione os dias, os tipos e os horários.');
 return p;
}
window.mcPushEnable=async function(){
 if(busy)return;setBusy(true);status('Verificando permissão de notificações…');
 try{
  if(!window.__fbUserEmail||!window.mcPushCloud)throw Error('Entre na sua conta na seção Sincronização.');
  const p=collect(),invite=document.getElementById('mcPushInvite')?.value.trim()||undefined,sessionKey=key();
  if(!('Notification' in window)||!navigator.serviceWorker)throw Error('Este navegador não admite notificações push.');
  if(await Notification.requestPermission()!=='granted')throw Error('Permissão não concedida. Confira as configurações do navegador.');
  status('Sincronizando e ativando…');
  if(key()!==sessionKey)throw Error('A conta mudou.');
  await window.mcPushCloud('enable',{...p,activationInvite:invite});
  if(key()!==sessionKey)throw Error('A conta mudou.');
  localStorage.setItem(sessionKey,JSON.stringify({enabled:true,prefs:p}));status('Notificações ativadas neste aparelho.');
 }catch(e){status(e.message||'Não foi possível ativar.')}finally{setBusy(false)}
};
window.mcPushDisable=async function(){
 if(busy)return;setBusy(true);
 try{await window.mcPushCloud('disable');localStorage.setItem(key(),JSON.stringify({enabled:false,prefs:pref()}));status('Notificações desativadas.')}catch(e){status('Não foi possível confirmar a desativação. Tente novamente com internet.')}finally{setBusy(false)}
};
window.mcPushTest=async function(){if(busy)return;setBusy(true);try{await window.mcPushCloud('test');status('Teste aceito para envio. Confira a central de notificações.')}catch(e){status('Teste não confirmado. Ative as notificações e tente novamente em um minuto.')}finally{setBusy(false)}};
let refreshTimer;window.mcPushRefresh=function(){clearTimeout(refreshTimer);if(!read()?.enabled||busy||typeof Notification==='undefined'||Notification.permission!=='granted'||!window.mcPushCloud)return;refreshTimer=setTimeout(async function(){if(!busy&&read()?.enabled){try{await window.mcPushCloud('enable',pref())}catch(e){status('Atualização dos lembretes não confirmada.')}}},1500)};
window.mcPushSignout=async function(){if(!read()?.enabled&&!localStorage.getItem(window.mcScopedKey('mcPushToken')))return true;try{await window.mcPushCloud('disable');localStorage.setItem(key(),JSON.stringify({enabled:false,prefs:pref()}));return true}catch(e){return false}};
})();
