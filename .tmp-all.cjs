const admin=require('firebase-admin');
admin.initializeApp({credential:admin.credential.cert({projectId:process.env.FIREBASE_PROJECT_ID,clientEmail:process.env.FIREBASE_CLIENT_EMAIL,privateKey:(process.env.FIREBASE_PRIVATE_KEY||'').replace(/\n/g,'\n')})});
const db=admin.firestore();const key=process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
const BASE='http://localhost:3444';
async function tok(u,c){const t=await admin.auth().createCustomToken(u,c||{});const r=await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${key}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:t,returnSecureToken:true})});const j=await r.json();return j.idToken;}
async function post(path,body,t){const r=await fetch(BASE+path,{method:'POST',headers:{'Content-Type':'application/json',...(t?{Authorization:'Bearer '+t}:{})},body:JSON.stringify(body)});return r.status+' '+((await r.text()).slice(0,140));}
(async()=>{
 const CLIENT='2EesAvM00Sfx1bKP5GfxhgkwyvF3',CLIENT2='6GWjSzC7EGKidzynzXYV',VENDOR='NWUK8GOmbWY8ddADofWv7Zfb4zV2',ADMIN='v5vfXm6A7FfXKG9OGIYLLl5aizq2';
 const CONV_V='xbZDtEusAZSlewDQlgnw',CONV_P='oMz4UWPJql5rFGtzUTK3';
 const [tC,tC2,tV,tA]=await Promise.all([tok(CLIENT),tok(CLIENT2),tok(VENDOR),tok(ADMIN,{role:'admin'})]);
 console.log('1 client→pro   :',await post('/api/notify/message',{conversationId:CONV_V,message:'Test client→pro : disponible pour un devis ?'},tC));
 console.log('2 pro→client   :',await post('/api/notify/message',{conversationId:CONV_V,message:'Test pro→client : oui bien sûr'},tV));
 console.log('3 client→planner:',await post('/api/notify/message',{conversationId:CONV_P,message:'Test client→planner'},tC2));
 console.log('4 admin→client :',await post('/api/notify/message',{conversationId:CONV_P,message:'Test admin→client'},tA));
 console.log('5 contact      :',await post('/api/contact',{name:'Test E2E',email:'junelamelon92@gmail.com',subject:'Test batterie',message:'Test envoi contact'}));
 console.log('6 signup alert :',await post('/api/notify/signup',{},tC));
 console.log('7 send-email   :',await post('/api/send-email',{to:'junelamelon92@gmail.com',subject:'[TEST] route generique',text:'Corps test'},tC));
 console.log('8 support      :',await post('/api/support/tickets',{subject:'Test ticket E2E',category:'technique',message:'Message de test support'},tC));
 const mc=await db.collection('market_conversations').limit(10).get();
 for(const d of mc.docs){const c=d.data();const ids=c.participant_ids||[];
   if(ids.length===2){console.log('9 market conv:',d.id,ids.join('/'));
     console.log('   send :',await post(`/api/market/conversations/${d.id}/messages`,{body:'Test message market'},await tok(ids[0])));break;}}
 const l=await db.collection('email_log').get();
 console.log('--- email_log (derniers 14) ---');
 l.docs.map(d=>d.data()).sort((a,b)=>String(b.created_at||b.at).localeCompare(String(a.created_at||a.at))).slice(0,14).forEach(x=>console.log(x.created_at||x.at,x.ok===undefined?'(route)':x.ok?'OK':'FAIL',x.to,'|',x.subject,x.error||''));
})().catch(e=>console.log('ERR',e.message));
