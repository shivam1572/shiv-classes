/* UI-only controls; email addresses are read from Firebase Auth, never persisted here. */
function v6Confirm(title,message){return new Promise(resolve=>{if(window.v6ModalResolve)closeModal();openModal(title,`<div class="v6dialog-icon">!</div><p id="v6ConfirmMessage"></p><div class="v6actions"><button class="v6secondary" onclick="closeModal()">Cancel</button><button class="v6primary" id="v6ConfirmYes">Confirm</button></div>`);document.getElementById('v6ConfirmMessage').textContent=message;window.v6ModalResolve=resolve;document.getElementById('v6ConfirmYes').onclick=()=>{window.v6ModalResolve=null;closeModal();resolve(true);};});}
async function v6Logout(){if(await v6Confirm('Sign out?','You can sign in again at any time.'))await signOutSecure();}
function v6AskEmail(){return new Promise(resolve=>{if(window.v6ModalResolve)closeModal();openModal('Reset password',`<form id="v6ResetForm" class="space-y-4"><div class="v6dialog-icon">✉</div><p>Enter your verified recovery email. We will send a reset link if the account is eligible.</p><label>Recovery email<input type="email" name="email" required maxlength="254" autocomplete="email" class="v6field"></label><button class="v6primary w-full">Send reset link</button></form>`);window.v6ModalResolve=resolve;document.getElementById('v6ResetForm').onsubmit=e=>{e.preventDefault();const email=e.target.elements.email.value.trim();window.v6ModalResolve=null;closeModal();resolve(email);};});}
function v6AccountResult(d,action){openModal('Account management',`<div class="v6dialog-icon v6success">✓</div><h3 class="font-bold text-lg" id="v6ResultTitle"></h3><div id="v4result" class="v6result"></div><button class="v6primary w-full" onclick="closeModal()">Done</button>`);document.getElementById('v6ResultTitle').textContent=({preflight:'Account check complete',stage:'Account created',enable:'Account enabled',disable:'Account disabled',reset:'Temporary password created',recover:'Recovery complete'})[action]||'Operation complete';const box=document.getElementById('v4result');const fields={studentId:'Student ID',status:'Account status',temporaryPassword:'Temporary password',existingAccount:'Existing account',stagingEnabled:'Account creation enabled',mode:'Mode',eligible:'Eligible',accountExists:'Account exists',canStage:'Can create account'};for(const [key,value] of Object.entries(d)){if(key==='reauthenticateAfter'||typeof value==='object')continue;const row=document.createElement('div');const label=document.createElement('span');label.textContent=fields[key]||key.replace(/([A-Z])/g,' $1');const val=document.createElement('strong');val.textContent=String(value);row.append(label,val);box.append(row);}if(d.temporaryPassword){const note=document.createElement('p');note.textContent='Share this temporary password privately. The student must change it on first sign-in.';box.append(note);}}
function v6QuickStudent(){return `<section class="v6quick max-w-6xl mx-auto px-4 pt-4"><button onclick="v6Jump('Attendance Log')">Attendance</button><button onclick="v6Jump('Weekly Test Marks')">Test results</button><button onclick="v6Jump('Fee Ledger')">Fees & receipts</button><button onclick="setView('homework')">Homework</button><button onclick="setView('learning')">Learning zone</button><button onclick="v6EmailRegister()">Email settings</button></section>`;}
function v6Jump(text){[...document.querySelectorAll('main h2')].find(e=>e.textContent.includes(text))?.scrollIntoView({behavior:'smooth',block:'center'});}
// Session-scoped RAM only; never persisted.
let v6EmailSession=null;
function v6ClearEmailCache(){if(v6EmailSession){clearTimeout(v6EmailSession.timer);v6EmailSession.cache.clear();v6EmailSession=null;}}
async function v6RefreshEmails(){
 const u=auth?.currentUser,g=generation,r=role;
 if(!u||!['admin','student'].includes(r)){v6ClearEmailCache();return;}
 if(!v6EmailSession||v6EmailSession.u!==u||v6EmailSession.g!==g||v6EmailSession.r!==r){v6ClearEmailCache();v6EmailSession={u,g,r,cache:new Map(),pending:new Map(),timer:null};}
 const s=v6EmailSession, valid=()=>v6EmailSession===s&&generation===g&&auth.currentUser===u&&role===r&&(r!=='admin'||adminActive());
 const selector=r==='admin'?'[data-v6-email]':'[data-v6-self-email]';
 const nodes=()=>[...document.querySelectorAll(selector)];
 const key=e=>r==='admin'?e.dataset.v6Email:'self';
 const paint=()=>{if(!valid())return;for(const e of nodes()){const v=s.cache.get(key(e));if(v&&v.until>Date.now())e.textContent='Recovery email: '+(v.error?'unavailable':v.email||'Not registered');}};
 const ids=[...new Set(nodes().map(key))].filter(k=>r==='student'||/^SC[0-9]{3,13}$/.test(k));
 if(!ids.length)return;
 paint();
 const missing=ids.filter(k=>!(s.cache.get(k)?.until>Date.now())&&!s.pending.has(k));
 for(let i=0;i<missing.length;i+=50){const batch=missing.slice(i,i+50);
 const job=Promise.resolve().then(async()=>{if(!valid())return;try{let emails;if(r==='student'){await u.reload();emails={self:u.emailVerified&&u.email&&!u.email.endsWith('.invalid')?u.email:null};}else{emails=(await v4Api('student-email-directory',{ids:batch})).emails;if(!emails||typeof emails!=='object')throw Error('Invalid response');}if(valid())for(const k of batch)s.cache.set(k,{email:emails[k]||null,until:Date.now()+30000});}catch{if(valid())for(const k of batch)s.cache.set(k,{error:true,until:Date.now()+5000});}finally{for(const k of batch)s.pending.delete(k);if(valid()){paint();clearTimeout(s.timer);s.timer=setTimeout(()=>{if(!valid())return;for(const [k,v] of s.cache)if(v.until<=Date.now())s.cache.delete(k);},31000);}}});
 for(const k of batch)s.pending.set(k,job);
 }
 await Promise.all([...new Set(ids.map(k=>s.pending.get(k)).filter(Boolean))]);paint();
}
window.addEventListener('focus',()=>{if(typeof auth!=='undefined'&&auth?.currentUser)v6RefreshEmails();});
