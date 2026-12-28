// Run locally ONLY after account is available. Creates private file with restrictive permissions.
const fs=require('fs'),crypto=require('crypto');
const {privateKey,publicKey}=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'});
const jwk=privateKey.export({format:'jwk'}),pub=publicKey.export({format:'jwk'});
const publicVapid=Buffer.concat([Buffer.from([4]),Buffer.from(pub.x,'base64url'),Buffer.from(pub.y,'base64url')]).toString('base64url');
const invite=crypto.randomBytes(32).toString('base64url');
const secrets={VAPID_PRIVATE_JWK:JSON.stringify(jwk),VAPID_PUBLIC_KEY:publicVapid,INVITE_HASH:crypto.createHash('sha256').update(invite).digest('base64url'),INVITE_CODE:invite};
fs.writeFileSync('notifications-free/.private-setup.json',JSON.stringify(secrets,null,2),{mode:0o600,flag:'wx'});console.log('Arquivo privado criado. NÃO enviar ao GitHub; inserir segredos apenas no painel Cloudflare.');
