import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, setDoc, getDoc, addDoc, collection, onSnapshot, serverTimestamp, query, orderBy, updateDoc } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const $ = (s,r=document)=>r.querySelector(s); const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const show=s=>{const e=typeof s==='string'?$(s):s; if(e)e.classList.remove('hidden');};
const hide=s=>{const e=typeof s==='string'?$(s):s; if(e)e.classList.add('hidden');};
let BEEP; try{ BEEP=new Audio('assets/beep.wav'); }catch{ BEEP=null; }
function toast(m){ const t=$('#toast'); if(t){t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),1600);} }

let app, auth, db, CURRENT_VIEW='home', UID=null;
let PREF={displayName:'', alertMode:'sound'};
let unsubMeds=null, unsubAgenda=null, unsubBem=null, unsubGaleria=null;

// Read ONLY from window to avoid scope issues
const appId = (window && window.appId) ? window.appId : 'default-app-id';
const firebaseConfig = (window && window.firebaseConfig) ? window.firebaseConfig : {};
const initialAuthToken = (window && window.initialAuthToken) ? window.initialAuthToken : null;

async function initFirebase(){
  app = initializeApp(firebaseConfig||{});
  auth = getAuth(app);
  db = getFirestore(app);
  return new Promise((resolve)=>{
    onAuthStateChanged(auth, async (user)=>{
      if(user){
        UID=user.uid; const uidEl=$('#conf-uid'); if(uidEl) uidEl.textContent=UID;
        await ensureDefaultDocs().catch(()=>{});
        renderAll(); bindRealtime(); resolve(user);
      }else{
        if(initialAuthToken){ signInWithCustomToken(auth, initialAuthToken).catch(async()=>{ await signInAnonymously(auth); }); }
        else{ signInAnonymously(auth).catch(()=>{}); }
      }
    });
  });
}
async function ensureDefaultDocs(){
  const prefRef = doc(db,'artifacts',appId,'users',UID,'settings','user_pref');
  const snap = await getDoc(prefRef);
  if(!snap.exists()) await setDoc(prefRef,{displayName:'',alertMode:'sound',createdAt:serverTimestamp()});
  else PREF={...PREF,...snap.data()};
  const stRef = doc(db,'artifacts',appId,'users',UID,'status','health');
  const st = await getDoc(stRef);
  if(!st.exists()) await setDoc(stRef,{level:'green',updatedAt:serverTimestamp()});
}
function renderGreeting(){ const el=$('#home-greeting'); if(!el)return; const n=(PREF.displayName||'').trim(); el.textContent=n?`Bem-vinda(o), ${n}!`:'Bem-vinda(o)!'; }
function renderFraseDoDia(){ const f=['Pequenos passos constroem grandes mudanças.','Respire fundo. Um dia de cada vez.','Cuidar de você também é prioridade.','Constância vence intensidade.','Você é capaz — continue.','Gentileza com você mesma é força.']; const a=$('#home-frase'); if(!a)return; a.textContent=f[Math.floor(Math.random()*f.length)]; }
function renderConfig(){ const n=$('#conf-nome'); if(n) n.value=PREF.displayName||''; $$('input[name="alerta"]').forEach(r=> r.checked = r.value===(PREF.alertMode||'sound')); }
function renderAll(){ renderGreeting(); renderFraseDoDia(); renderConfig(); }
function changeView(v){ $$('.view').forEach(x=>hide(x)); show(`#view-${v}`); $$('.navbtn').forEach(b=>b.classList.remove('active')); const btn=$(`.navbtn[data-view="${v}"]`); if(btn) btn.classList.add('active'); CURRENT_VIEW=v; if(v==='home') renderFraseDoDia(); }
function openModal(id){ show(id); } function closeModal(id){ hide(id); }
function bindNavbar(){ $$('.navbtn').forEach(b=> b.addEventListener('click', ()=> changeView(b.getAttribute('data-view')))); }
function bindFab(){ $('#fab')?.addEventListener('click', ()=>{ const v=CURRENT_VIEW; if(v==='home'||v==='remedios') return openModal('#modal-remedio'); if(v==='agenda') return openModal('#modal-agenda'); if(v==='bem') return openModal('#modal-bem'); if(v==='galeria') return openModal('#modal-galeria'); }); }
function bindModalCancels(){ $('#med-cancelar')?.addEventListener('click',()=>closeModal('#modal-remedio')); $('#age-cancelar')?.addEventListener('click',()=>closeModal('#modal-agenda')); $('#bem-cancelar')?.addEventListener('click',()=>closeModal('#modal-bem')); $('#gal-cancelar')?.addEventListener('click',()=>closeModal('#modal-galeria')); }

function colPath(c){ return collection(db,'artifacts',appId,'users',UID,'data',c); }
function bindRealtime(){
  unsubMeds?.(); unsubAgenda?.(); unsubBem?.(); unsubGaleria?.();
  unsubMeds = onSnapshot(query(colPath('meds'), orderBy('hora','asc')),(snap)=>{ const w=$('#list-meds'); if(!w)return; w.innerHTML=''; snap.forEach(d=>{ const it=d.data(); const row=document.createElement('div'); row.className='item'; row.innerHTML=`<div><strong>${it.nome||'-'}</strong><br><span class="muted">${it.dose||''}</span></div><div><span class="badge ${it.critico?'warn':''}">${it.hora||'--:--'}</span></div>`; w.appendChild(row); }); });
  unsubAgenda = onSnapshot(query(colPath('agenda'), orderBy('data','asc')),(snap)=>{ const w=$('#list-agenda'); if(!w)return; w.innerHTML=''; snap.forEach(d=>{ const it=d.data(); const row=document.createElement('div'); row.className='item'; row.innerHTML=`<div><strong>${it.nome||'-'}</strong><br><span class="muted">${it.data||''} ${it.hora||''}</span></div><div><span class="badge">${(it.local||'').slice(0,18)}</span></div>`; w.appendChild(row); }); });
  unsubBem = onSnapshot(query(colPath('bem'), orderBy('data','asc')),(snap)=>{ const w=$('#list-bem'); if(!w)return; w.innerHTML=''; snap.forEach(d=>{ const it=d.data(); const row=document.createElement('div'); row.className='item'; row.innerHTML=`<div><strong>${it.nome||'-'}</strong><br><span class="muted">${it.data||''} ${it.hora||''}</span></div><div><span class="badge">${(it.obs||'').slice(0,18)}</span></div>`; w.appendChild(row); }); });
  unsubGaleria = onSnapshot(query(colPath('galeria'), orderBy('createdAt','desc')),(snap)=>{ const g=$('#list-galeria'); if(!g)return; g.innerHTML=''; snap.forEach(d=>{ const it=d.data(); const t=document.createElement('div'); t.className='tile'; t.innerHTML=`<img src="${it.url||''}" alt="${it.nome||''}"/><div style="margin-top:6px"><strong>${it.nome||'-'}</strong></div>`; g.appendChild(t); }); });
}
function weekValues(sel){ return $$('input[name="dias"]', $(sel)).filter(x=>x.checked).map(x=>x.value); }
function bindSaves(){
  $('#med-salvar')?.addEventListener('click', async ()=>{
    try{
      const nome=$('#med-nome').value.trim(), dose=$('#med-dose').value.trim(), hora=$('#med-hora').value, obs=$('#med-obs').value.trim(), crit=$('#med-critico').checked, dias=weekValues('#med-dias');
      if(!nome || !hora || !dias.length) return toast('Preencha nome, horário e dias.');
      await addDoc(colPath('meds'), {nome,dose,hora,obs:obs,critico:crit,dias,createdAt:serverTimestamp()});
      const stRef=doc(db,'artifacts',appId,'users',UID,'status','health'); await updateDoc(stRef,{level:crit?'yellow':'green',updatedAt:serverTimestamp()}).catch(()=>{});
      closeModal('#modal-remedio'); toast('Remédio salvo!');
    }catch(e){ console.warn(e); toast('Falha ao salvar. Verifique Firebase.'); }
  });
  $('#age-salvar')?.addEventListener('click', async ()=>{
    try{
      const nome=$('#age-nome').value.trim(), data=$('#age-data').value, hora=$('#age-hora').value, local=$('#age-local').value.trim(), obs=$('#age-obs').value.trim();
      if(!nome || !data || !hora) return toast('Preencha nome, data e hora.');
      await addDoc(colPath('agenda'), {nome,data,hora,local,obs,createdAt:serverTimestamp()});
      closeModal('#modal-agenda'); toast('Compromisso salvo!');
    }catch(e){ console.warn(e); toast('Falha ao salvar.'); }
  });
  $('#bem-salvar')?.addEventListener('click', async ()=>{
    try{
      const nome=$('#bem-nome').value.trim(), data=$('#bem-data').value, hora=$('#bem-hora').value, obs=$('#bem-obs').value.trim(), dias=weekValues('#bem-dias');
      if(!nome || !data || !hora) return toast('Preencha nome, data e hora.');
      await addDoc(colPath('bem'), {nome,data,hora,obs,dias,createdAt:serverTimestamp()});
      closeModal('#modal-bem'); toast('Atividade salva!');
    }catch(e){ console.warn(e); toast('Falha ao salvar.'); }
  });
  $('#gal-salvar')?.addEventListener('click', async ()=>{
    try{
      const nome=$('#gal-nome').value.trim(), url=$('#gal-url').value.trim(), obs=$('#gal-obs').value.trim();
      if(!nome || !url) return toast('Preencha nome e URL.');
      await addDoc(colPath('galeria'), {nome,url,obs,createdAt:serverTimestamp()});
      closeModal('#modal-galeria'); toast('Imagem salva!');
    }catch(e){ console.warn(e); toast('Falha ao salvar.'); }
  });
}
function bindConfig(){
  $('#conf-salvar')?.addEventListener('click', async ()=>{
    try{
      PREF.displayName=$('#conf-nome').value.trim();
      const alerta=$$('input[name="alerta"]').find(r=>r.checked)?.value||'sound'; PREF.alertMode=alerta;
      const prefRef=doc(db,'artifacts',appId,'users',UID,'settings','user_pref');
      await setDoc(prefRef,{...PREF,updatedAt:serverTimestamp()},{merge:true});
    }catch(e){ console.warn(e); }
    renderGreeting(); toast('Preferências salvas!');
  });
  $('#btn-parear')?.addEventListener('click', async ()=>{
    try{
      const code=Math.random().toString(36).substring(2,8).toUpperCase();
      const codeRef=doc(db,'artifacts',appId,'public','monitoring',code);
      await setDoc(codeRef,{patientId:UID,createdAt:serverTimestamp()},{merge:true});
      $('#parear-codigo').textContent=code; toast('Código gerado!');
    }catch(e){ console.warn(e); toast('Falha ao gerar código.'); }
  });
}
let monitorUnsubStatus=null, monitorUnsubMeds=null, monitorUnsubAgenda=null;
function bindConexao(){
  $('#btn-conectar')?.addEventListener('click', async ()=>{
    try{
      const code=($('#inp-code').value||'').trim().toUpperCase(); if(!code||code.length<6){ toast('Código inválido.'); return; }
      const codeRef=doc(db,'artifacts',appId,'public','monitoring',code); const snap=await getDoc(codeRef);
      if(!snap.exists()){ toast('Código não encontrado.'); return; }
      const {patientId}=snap.data()||{}; if(!patientId){ toast('Código sem paciente.'); return; }
      monitorUnsubStatus?.(); monitorUnsubMeds?.(); monitorUnsubAgenda?.();
      const stRef=doc(db,'artifacts',appId,'users',patientId,'status','health');
      monitorUnsubStatus = onSnapshot(stRef,(ds)=>{ const lvl=(ds.exists()&&ds.data().level)||'green'; const b=$('#monitor-status'); if(b){ b.textContent=lvl.toUpperCase(); b.className='badge '+(lvl==='red'?'danger':(lvl==='yellow'?'warn':'ok')); } });
      monitorUnsubMeds = onSnapshot(collection(db,'artifacts',appId,'users',patientId,'data','meds'),(s)=> renderMonitorList(s,'med'));
      monitorUnsubAgenda = onSnapshot(collection(db,'artifacts',appId,'users',patientId,'data','agenda'),(s)=> renderMonitorList(s,'agenda'));
      show('#monitor-panel'); toast('Conectado ao paciente!');
    }catch(e){ console.warn(e); toast('Falha ao conectar.'); }
  });
}
function renderMonitorList(snapshot, kind){
  const list=$('#monitor-list'); if(!list)return; const todayISO=new Date().toISOString().slice(0,10); const items=[];
  snapshot.forEach(d=>{ const it=d.data(); if(kind==='med'){ items.push(`<div class="item"><div><strong>${it.nome||'-'}</strong><br><span class="muted">${it.dose||''}</span></div><div><span class="badge ${it.critico?'warn':''}">${it.hora||'--:--'}</span></div></div>`); } else { if(it.data===todayISO){ items.push(`<div class="item"><div><strong>${it.nome||'-'}</strong><br><span class="muted">${it.data||''} ${it.hora||''}</span></div><div><span class="badge">${(it.local||'').slice(0,18)}</span></div></div>`); } } });
  list.innerHTML=items.join('');
}
function bindOnboarding(){
  $('#onb-proximo')?.addEventListener('click', async ()=>{
    const nome=$('#onb-nome').value.trim();
    if(!nome) return toast('Informe seu nome ou apelido.');
    // Salva se possível, mas SEM travar o fluxo
    try{
      if(UID){ await setDoc(doc(db,'artifacts',appId,'users',UID,'settings','user_pref'),{displayName:nome},{merge:true}); }
      PREF.displayName=nome;
    }catch(e){ console.warn('Falha ao salvar nome (seguindo fluxo).', e); }
    goToPrivacy();
  });
  $('#onb-pular')?.addEventListener('click', ()=> goToPrivacy());
  $('#privacy-agree')?.addEventListener('click', ()=> goToApp());
  $('#privacy-decline')?.addEventListener('click', ()=>{ toast('Sem consentimento, alguns recursos podem não funcionar.'); goToApp(); });
  $('#privacy-force')?.addEventListener('click', ()=> goToApp());
}
function goToPrivacy(){ hide('#welcome-screen'); show('#privacy-screen'); }
function goToApp(){ hide('#welcome-screen'); hide('#privacy-screen'); show('#app-screen'); renderAll(); changeView('home'); }
if('serviceWorker' in navigator){ navigator.serviceWorker.register('sw.js').catch(()=>{}); }
document.addEventListener('DOMContentLoaded', async ()=>{ bindNavbar(); bindFab(); bindModalCancels(); bindSaves(); bindConfig(); bindConexao(); bindOnboarding(); await initFirebase().catch(()=>{}); });
