import { app, auth, functions } from './firebase-init.js';
import { httpsCallable } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-functions.js';
const call = (name, data = {}) => httpsCallable(functions, name)(data);
const $ = (id) => document.getElementById(id);
let account = null;
let storeState = { isOpen: false, items: [], orders: [] };
let qrScanner = null;

function text(node, value) { if (node) node.textContent = String(value ?? ''); }
function safe(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function say(id, message, error = false) {
  const node = $(id); if (!node) return;
  node.textContent = message;
  node.className = `text-xs ${error ? 'text-rose-700' : 'text-slate-600'}`;
}
function allowedStaff() { return !!account && ['principal','teacher','clerk'].includes(account.role); }
function canManageStore() { return !!account && ['principal','clerk','librarian'].includes(account.role); }
function canOrderStore() { return !!account && ['student','teacher'].includes(account.role); }
function showNav() {
  $('studentIdCardsNav')?.classList.toggle('hidden', !allowedStaff());
  $('schoolStoreNav')?.classList.toggle('hidden', !(canManageStore() || canOrderStore()));
  $('storeAdminControls')?.classList.toggle('hidden', !canManageStore());
  $('storeAddItemBox')?.classList.toggle('hidden', !canManageStore());
  $('sixMonthUpdatePanel')?.classList.toggle('hidden', !['principal','teacher'].includes(account?.role));
}
function onAccount(event) {
  account = event.detail || window.SchoolAxisAccount || null;
  if (!account) return;
  showNav();
  if (window.SchoolAxisDemoMode) {
    $('studentIdCardsNav')?.classList.add('hidden');
    $('schoolStoreNav')?.classList.add('hidden');
    $('sixMonthUpdatePanel')?.classList.add('hidden');
    say('storeStatusMessage','Demo Mode is read-only. Live store and student services are disabled.');
    return;
  }
  if (['principal','teacher'].includes(account.role)) loadDueProfiles();
  if (canManageStore() || canOrderStore()) loadStore();
}
window.addEventListener('schoolaxis:account', onAccount);
if (window.SchoolAxisAccount) onAccount({ detail: window.SchoolAxisAccount });

async function loadQRCodeLibrary() {
  if (window.QRCode) return;
  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
    script.onload = resolve; script.onerror = () => reject(new Error('QR library could not load. Check the internet connection.'));
    document.head.appendChild(script);
  });
}
async function photoUrlForStudent(studentRecordId) {
  if (!studentRecordId) return '';
  try { const { data } = await call('getStudentProfilePhotoUrl', { studentRecordId, classDiv: account?.role === 'teacher' ? (account.selectedClassDiv || window.SchoolAxisSelectedClass || '') : '' }); return data.url || ''; }
  catch (_) { return ''; }
}
async function printStudentIdCard(profile, qrPayload, idNumber, win, studentRecordId) {
  if (!win || win.closed) throw new Error('The print window was blocked. Allow pop-ups and try again.');
  await loadQRCodeLibrary();
  const photoUrl = await photoUrlForStudent(studentRecordId);
  const payload = JSON.stringify(qrPayload);
  const photoUrlLiteral = JSON.stringify(photoUrl || '');
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Student ID Card</title><style>
  *{box-sizing:border-box}body{font-family:Arial,sans-serif;background:#eef4fa;padding:24px;color:#10233d}.card{width:340px;min-height:214px;margin:auto;border:2px solid #174b7b;border-radius:16px;background:#fff;overflow:hidden}.head{background:#102f57;color:white;text-align:center;padding:10px}.brand{font-size:17px;font-weight:800;letter-spacing:2px}.tag{font-size:10px;color:#8ff4df;letter-spacing:3px;margin-top:3px}.body{display:flex;gap:12px;padding:14px}.photo{width:78px;height:96px;object-fit:cover;border:1px solid #ccd6e3;border-radius:7px;background:#e8eef5}.details{font-size:11px;line-height:1.8;flex:1}.name{font-size:15px;font-weight:800;margin-bottom:5px}.qr{width:92px;height:92px;display:grid;place-items:center}.id{font-size:9px;color:#52657d;margin-top:6px}.foot{text-align:center;padding:7px;background:#eff6ff;font-size:9px;color:#35516e}@media print{body{background:white;padding:0}.card{margin:0;box-shadow:none}}
  </style><script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"><\/script></head><body><div class="card"><div class="head"><div class="brand">${safe(profile.schoolName || 'SCHOOL AXIS')}</div><div class="tag">GO DIGITAL</div></div><div class="body"><img class="photo" src="${safe(photoUrl || './icon-192.webp')}" onerror="this.src='./icon-192.webp'"><div class="details"><div class="name">${safe(profile.studentName)}</div><div>Class: <b>${safe(profile.classDiv)}</b></div><div>Roll No: <b>${safe(profile.rollNo || '—')}</b></div><div>GR No: <b>${safe(profile.grNo || '—')}</b></div><div class="id">ID: ${safe(idNumber)}</div></div><div class="qr" id="qr"></div></div><div class="foot">If found, please return this card to the school office.</div></div><script>
  const payload=${payload};const privatePhotoUrl=${photoUrlLiteral};window.onload=()=>{if(!window.QRCode){document.body.insertAdjacentText('afterbegin','QR library unavailable. Connect to the internet and retry.');return;}new QRCode(document.getElementById('qr'),{text:payload,width:88,height:88,correctLevel:QRCode.CorrectLevel.M});setTimeout(()=>window.print(),650);};window.addEventListener('afterprint',()=>{try{if(privatePhotoUrl&&window.opener)if(privatePhotoUrl.startsWith('blob:'))window.opener.URL.revokeObjectURL(privatePhotoUrl);}catch(_){}});
  <\/script></body></html>`);
  win.document.close();
}
async function searchStudents() {
  const name = $('idSearchName')?.value.trim() || '';
  const classDiv = $('idSearchClass')?.value.trim() || '';
  if (name.length < 2 && !classDiv) return say('idCardMessage','Enter at least 2 letters of a name or a class/division.',true);
  say('idCardMessage','Searching student records…');
  $('idSearchResults')?.replaceChildren();
  try {
    const effectiveClass = account?.role === 'teacher' ? (account.selectedClassDiv || window.SchoolAxisSelectedClass || '') : classDiv;
    const { data } = await call('schoolSearchStudentsForIdCard', { name, classDiv: effectiveClass });
    const rows = data.results || [];
    if (!rows.length) return say('idCardMessage','No student found. Check the spelling and class/division.');
    say('idCardMessage', `${rows.length} matching student profile(s) found.`);
    for (const student of rows) {
      const row = document.createElement('div'); row.className = 'border rounded-xl p-3 flex flex-wrap items-center justify-between gap-3';
      const info = document.createElement('div'); info.className = 'min-w-0 flex-1';
      const title = document.createElement('p'); title.className = 'font-bold text-sm'; title.textContent = student.studentName;
      const sub = document.createElement('p'); sub.className = 'text-xs text-slate-600'; sub.textContent = `${student.classDiv || 'Class not set'} · Roll ${student.rollNo || '—'} · GR ${student.grNo || '—'}`;
      info.append(title, sub);
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'bg-indigo-600 text-white px-3 py-2 rounded-lg text-xs font-semibold'; btn.textContent = 'Generate ID Card';
      btn.addEventListener('click', async () => {
        // Open synchronously inside the user gesture so browsers do not block the print popup after the network call.
        const printWindow = window.open('', '_blank', 'width=720,height=640');
        if (!printWindow) return say('idCardMessage', 'Allow pop-ups for this site, then generate the ID card again.', true);
        printWindow.document.write('<!doctype html><title>Preparing Student ID Card</title><p style="font:16px Arial;padding:24px">Preparing your secure ID card…</p>');
        btn.disabled = true; btn.textContent = 'Generating…';
        try { const result = await call('issueStudentIdCard', { studentRecordId: student.id, classDiv: account?.role === 'teacher' ? (account.selectedClassDiv || window.SchoolAxisSelectedClass || '') : '' }); await printStudentIdCard(result.data.profile, result.data.qrPayload, result.data.idNumber, printWindow, student.id); btn.textContent = 'Card Generated'; }
        catch (e) { if (!printWindow.closed) printWindow.close(); btn.disabled = false; btn.textContent = 'Generate ID Card'; say('idCardMessage', e.message || 'Could not generate the ID card.', true); }
      });
      row.append(info, btn); $('idSearchResults').append(row);
    }
  } catch (e) { say('idCardMessage', e.message || 'Student search failed.', true); }
}

async function stopScanner() {
  if (qrScanner?.stream) qrScanner.stream.getTracks().forEach(t => t.stop());
  qrScanner?.overlay?.remove(); qrScanner = null;
}
async function scanStudentQR() {
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) return say('idCardMessage','Camera scanning requires HTTPS and camera permission. You can use Name + Class search instead.',true);
  if (!('BarcodeDetector' in window)) return say('idCardMessage','QR camera scanning is not supported in this browser. Use current Chrome or Edge, or search by name and class.',true);
  await stopScanner();
  let stream;
  try {
    const detector = new BarcodeDetector({ formats: ['qr_code'] });
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } });
    const overlay = document.createElement('div'); overlay.className = 'fixed inset-0 z-[9999] bg-slate-950/95 p-4 grid place-items-center';
    const wrap = document.createElement('div'); wrap.className = 'w-full max-w-lg space-y-3 text-white';
    const title = document.createElement('p'); title.className = 'font-bold'; title.textContent = 'Scan a School Axis student QR code';
    const video = document.createElement('video'); video.className = 'w-full rounded-xl'; video.playsInline = true; video.muted = true; video.srcObject = stream;
    const close = document.createElement('button'); close.type = 'button'; close.className = 'bg-rose-600 px-4 py-2 rounded-lg text-sm'; close.textContent = 'Close scanner';
    wrap.append(title, video, close); overlay.append(wrap); document.body.append(overlay); await video.play(); qrScanner = { stream, overlay };
    close.onclick = stopScanner;
    const tick = async () => {
      if (!qrScanner || qrScanner.overlay !== overlay) return;
      try {
        const codes = await detector.detect(video);
        if (codes.length) {
          const payload = codes[0].rawValue;
          await stopScanner();
          say('idCardMessage','QR detected. Verifying card and loading student profile…');
          const { data } = await call('resolveStudentIdCardQr', { qrPayload: payload, classDiv: account?.role === 'teacher' ? (account.selectedClassDiv || window.SchoolAxisSelectedClass || '') : '' });
          const p = data.profile || {};
          $('idScanResult').classList.remove('hidden');
          $('idScanResult').innerHTML = `<div class="font-bold text-base">${safe(p.studentName)}</div><div>${safe(p.classDiv)} · Roll ${safe(p.rollNo || '—')} · GR ${safe(p.grNo || '—')}</div>${p.heightCm ? `<div>Height: ${safe(p.heightCm)} cm</div>` : ''}${p.weightKg ? `<div>Weight: ${safe(p.weightKg)} kg</div>` : ''}<div class="text-xs text-slate-600 mt-1">${safe(p.schoolName)}</div>`;
          say('idCardMessage','Student profile loaded successfully.'); return;
        }
      } catch (e) { if (e.code) { await stopScanner(); say('idCardMessage', e.message || 'QR verification failed.', true); return; } }
      requestAnimationFrame(tick);
    };
    tick();
  } catch (e) { stream?.getTracks().forEach(t => t.stop()); await stopScanner(); say('idCardMessage',e.message||'Could not start the camera scanner.',true); }
}

async function loadDueProfiles() {
  if (!allowedStaff()) return;
  say('profileUpdateMessage','Checking six-month update schedule…');
  $('dueProfilesList')?.replaceChildren();
  try {
    const { data } = await call('getDueStudentProfileUpdates', { classDiv: account?.role === 'teacher' ? (account.selectedClassDiv || window.SchoolAxisSelectedClass || '') : '' });
    const rows = data.students || [];
    say('profileUpdateMessage', rows.length ? `${rows.length} student profile(s) need a six-month update.` : 'All assigned student profiles are up to date.');
    for (const student of rows) {
      const card = document.createElement('form'); card.className = 'rounded-xl border p-3 space-y-2'; card.dataset.studentId = student.id;
      const dueText = student.lastUpdatedAt ? `Last updated: ${new Date(student.lastUpdatedAt).toLocaleDateString()}` : 'First six-month profile update is due.';
      card.innerHTML = `<div><p class="font-bold text-sm">${safe(student.studentName)}</p><p class="text-xs text-slate-600">${safe(student.classDiv)} · Roll ${safe(student.rollNo || '—')} · ${safe(dueText)}</p></div><div class="grid grid-cols-2 gap-2"><label class="text-xs">Height (cm)<input name="heightCm" type="number" min="30" max="250" step="0.1" required value="${safe(student.heightCm || '')}" class="mt-1"></label><label class="text-xs">Weight (kg)<input name="weightKg" type="number" min="2" max="250" step="0.1" required value="${safe(student.weightKg || '')}" class="mt-1"></label></div><label class="block text-xs">New student photo (required)<input name="photo" type="file" accept="image/*" capture="environment" required class="mt-1"></label><button class="save-physical bg-emerald-600 text-white px-4 py-2 rounded-lg text-xs font-semibold" type="submit">Save Six-Month Update</button>`;
      card.addEventListener('submit', savePhysicalUpdate); $('dueProfilesList').append(card);
    }
  } catch (e) { say('profileUpdateMessage',e.message||'Could not load due profiles.',true); }
}
async function savePhysicalUpdate(event) {
  event.preventDefault(); const form = event.currentTarget; const button = form.querySelector('button[type="submit"]');
  const studentRecordId = form.dataset.studentId; const file = form.elements.photo.files?.[0];
  const heightCm = Number(form.elements.heightCm.value), weightKg = Number(form.elements.weightKg.value);
  if (!file || !file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) return say('profileUpdateMessage','Choose a student photo smaller than 5 MB.',true);
  if (!Number.isFinite(heightCm) || heightCm < 30 || heightCm > 250 || !Number.isFinite(weightKg) || weightKg < 2 || weightKg > 250) return say('profileUpdateMessage','Enter valid height and weight values.',true);
  button.disabled = true; button.textContent = 'Uploading photo & saving…';
  try {
    const classDiv = account?.role === 'teacher' ? (account.selectedClassDiv || window.SchoolAxisSelectedClass || '') : '';
    const upload = await call('getStudentProfilePhotoUploadUrl', { studentRecordId, contentType: file.type, classDiv });
    const uploaded = await fetch(upload.data.uploadUrl, { method: 'PUT', headers: { 'Content-Type': upload.data.contentType }, body: file });
    if (!uploaded.ok) throw new Error(`Photo upload failed (${uploaded.status}). Check the Storage CORS setup and try again.`);
    const path = upload.data.photoPath;
    await call('saveStudentProfileSixMonthUpdate',{studentRecordId,heightCm,weightKg,photoPath:path,classDiv});
    form.remove(); say('profileUpdateMessage','Student profile updated. Next update is due in six calendar months.');
  } catch (e) { button.disabled = false; button.textContent = 'Save Six-Month Update'; say('profileUpdateMessage',e.message||'Could not save student update.',true); }
}

async function loadStore() {
  if (!(canManageStore() || canOrderStore())) return;
  say('storeStatusMessage','Checking store availability…');
  try {
    const { data } = await call('storeGetCatalog'); storeState = data;
    const open = data.isOpen === true;
    const badge = $('storeStatusBadge'); badge.textContent = open ? 'OPEN · ORDERS ENABLED' : 'CLOSED / OFFLINE';
    badge.className = `text-xs font-bold rounded-full px-3 py-1 ${open ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`;
    text($('storeStatusMessage'), `${data.statusMessage || (open ? 'Store is open.' : 'Store is closed.')} ${navigator.onLine ? '' : 'Your device is offline.'}`);
    renderStore();
  } catch (e) {
    // Fail closed: stale catalogue data must never leave order buttons enabled when
    // the server's current availability cannot be confirmed.
    storeState = { ...storeState, isOpen: false };
    renderStore();
    const badge = $('storeStatusBadge'); if (badge) { badge.textContent = 'AVAILABILITY UNKNOWN'; badge.className = 'text-xs font-bold rounded-full px-3 py-1 bg-amber-100 text-amber-800'; }
    say('storeStatusMessage', e.message || 'Could not load store availability. Orders are disabled until availability can be confirmed.', true);
  }
}
function renderStore() {
  const catalog = $('storeCatalog'); catalog.replaceChildren();
  const online = navigator.onLine; const accepting = storeState.isOpen && online;
  const badge = $('storeStatusBadge');
  if (badge) {
    badge.textContent = !online ? 'DEVICE OFFLINE · ORDERS DISABLED' : (storeState.isOpen ? 'OPEN · ORDERS ENABLED' : 'CLOSED / OFFLINE');
    badge.className = `text-xs font-bold rounded-full px-3 py-1 ${accepting ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`;
  }
  if (!storeState.items?.length) catalog.append(Object.assign(document.createElement('p'),{className:'text-xs text-slate-500',textContent:'No store products have been added yet.'}));
  for (const item of storeState.items || []) {
    const card = document.createElement('div'); card.className='border rounded-xl p-3 space-y-2';
    const heading = document.createElement('div'); heading.className='flex items-start justify-between gap-2';
    const info=document.createElement('div'); info.className='min-w-0';
    const name=document.createElement('p'); name.className='font-bold text-sm'; name.textContent=item.name;
    const cat=document.createElement('p'); cat.className='text-[11px] text-indigo-700'; cat.textContent=item.category;
    const desc=document.createElement('p'); desc.className='text-xs text-slate-500'; desc.textContent=item.description||'';
    info.append(name,cat,desc);
    const stock=document.createElement('span'); stock.className=`text-[11px] font-bold rounded-full px-2 py-1 ${item.availableQty>0?'bg-emerald-50 text-emerald-700':'bg-rose-50 text-rose-700'}`; stock.textContent=item.availableQty>0?`${item.availableQty} available`:'Out of stock';
    heading.append(info,stock); card.append(heading);
    const price=document.createElement('p'); price.className='font-bold text-sm'; price.textContent=`₹${Number(item.price).toFixed(2)}`; card.append(price);
    if (canOrderStore()) {
      const row=document.createElement('div'); row.className='flex gap-2';
      const qty=document.createElement('input'); qty.type='number'; qty.min='1'; qty.max=String(Math.min(item.availableQty,20)); qty.value='1'; qty.className='max-w-20'; qty.setAttribute('aria-label','Quantity');
      const btn=document.createElement('button'); btn.type='button'; btn.className='flex-1 rounded-lg bg-indigo-600 text-white px-3 py-2 text-xs font-semibold disabled:opacity-40'; btn.textContent='Order for Pickup'; btn.disabled=!accepting||item.availableQty<1;
      btn.addEventListener('click',async()=>{const quantity=Number(qty.value);if(!navigator.onLine)return say('storeStatusMessage','You are offline. No order was created.',true);if(!storeState.isOpen)return say('storeStatusMessage','Store is offline or closed. No order was created.',true);if(!Number.isInteger(quantity)||quantity<1||quantity>item.availableQty)return say('storeStatusMessage','Enter a quantity within the available stock.',true);btn.disabled=true;btn.textContent='Placing order…';try{const {data}=await call('storePlaceOrder',{items:[{itemId:item.id,quantity}]});say('storeStatusMessage',`Order ${data.orderId} reserved for pickup. Total ₹${Number(data.totalAmount).toFixed(2)}.`);await loadStore();}catch(e){btn.disabled=false;btn.textContent='Order for Pickup';say('storeStatusMessage',e.message||'Order failed.',true);}});
      row.append(qty,btn); card.append(row);
    }
    if (canManageStore()) {
      const edit=document.createElement('button'); edit.type='button'; edit.className='border rounded-lg px-3 py-2 text-xs font-semibold'; edit.textContent='Edit item / stock';
      edit.addEventListener('click',()=>{ $('storeEditItemId').value=item.id; $('storeItemName').value=item.name; $('storeItemCategory').value=item.category; $('storeItemPrice').value=item.price; $('storeItemQty').value=item.availableQty; $('storeItemDescription').value=item.description||''; $('storeItemName').focus(); }); card.append(edit);
    }
    catalog.append(card);
  }
  const orders=$('storeOrdersList'); orders.replaceChildren();
  const isAdmin=canManageStore(); text($('storeOrdersMessage'), isAdmin?'Store staff can confirm pickup after checking the order at the counter.':'Your latest orders are shown below. Present the order number at the store counter.');
  if (!storeState.orders?.length) orders.append(Object.assign(document.createElement('p'),{className:'text-xs text-slate-500',textContent:'No orders found.'}));
  for(const order of storeState.orders||[]){
    const card=document.createElement('div');card.className='border rounded-xl p-3 flex flex-wrap items-center justify-between gap-2';
    const info=document.createElement('div');info.className='text-xs';
    const lines=(order.items||[]).map(i=>`${i.name} × ${i.quantity}`).join(', ');
    const title=document.createElement('p');title.className='font-bold';title.textContent=`Order ${order.id}`;
    const detail=document.createElement('p');detail.className='text-slate-600 mt-1';detail.textContent=`${lines} · ₹${Number(order.totalAmount||0).toFixed(2)} · ${order.status}`;
    info.append(title,detail);card.append(info);
    if(isAdmin && order.status==='Reserved for pickup'){
      const btn=document.createElement('button');btn.type='button';btn.className='bg-emerald-600 text-white px-3 py-2 rounded-lg text-xs font-semibold';btn.textContent='Confirm Picked Up';btn.disabled=!storeState.isOpen||!navigator.onLine;
      btn.addEventListener('click',async()=>{btn.disabled=true;btn.textContent='Saving…';try{await call('storeMarkOrderPickedUp',{orderId:order.id});await loadStore();}catch(e){btn.disabled=false;btn.textContent='Confirm Picked Up';say('storeStatusMessage',e.message,true);}});card.append(btn);
    }
    orders.append(card);
  }
}
async function setStoreOpen(isOpen) {
  if (!navigator.onLine) return say('storeStatusMessage','Your device is offline. Store status was not changed.',true);
  const statusMessage = isOpen ? 'Store is open for orders and pickup.' : 'The school store is currently closed. Online orders are disabled.';
  try { await call('storeSetOpenStatus',{isOpen,statusMessage}); await loadStore(); }
  catch(e) { say('storeStatusMessage',e.message||'Could not update store status.',true); }
}
async function saveStoreItem() {
  if (!navigator.onLine) return say('storeStatusMessage','Your device is offline. No stock entry was saved.',true);
  const item={id:$('storeEditItemId').value,name:$('storeItemName').value.trim(),category:$('storeItemCategory').value,price:Number($('storeItemPrice').value),availableQty:Number($('storeItemQty').value),description:$('storeItemDescription').value.trim(),active:true};
  try { await call('storeAdminSaveItem',item); $('storeItemName').value='';$('storeItemPrice').value='';$('storeItemQty').value='';$('storeItemDescription').value='';$('storeEditItemId').value='';say('storeStatusMessage','Store item and available stock saved.');await loadStore(); }
  catch(e) { say('storeStatusMessage',e.message||'Could not save the store item.',true); }
}
$('idSearchBtn')?.addEventListener('click',searchStudents);
$('idSearchName')?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();searchStudents();}});
$('idSearchClass')?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();searchStudents();}});
$('idScanBtn')?.addEventListener('click',scanStudentQR);
$('loadDueProfilesBtn')?.addEventListener('click',loadDueProfiles);
$('storeOpenBtn')?.addEventListener('click',()=>setStoreOpen(true));
$('storeCloseBtn')?.addEventListener('click',()=>setStoreOpen(false));
$('storeSaveItemBtn')?.addEventListener('click',saveStoreItem);
$('storeClearItemBtn')?.addEventListener('click',()=>{ $('storeEditItemId').value='';$('storeItemName').value='';$('storeItemCategory').value='Books';$('storeItemPrice').value='';$('storeItemQty').value='';$('storeItemDescription').value=''; });
window.addEventListener('online',()=>{if(canManageStore()||canOrderStore())loadStore();});
window.addEventListener('offline',()=>{say('storeStatusMessage','Your device is offline. Store orders are disabled; no order can be created.');renderStore();});
