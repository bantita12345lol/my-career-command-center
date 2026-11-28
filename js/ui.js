/* ===== UI: shell, modals, toasts, actions ===== */
const NAV = [
  ['dashboard','Dashboard','แดชบอร์ด'],
  ['applications','My Applications','ใบสมัครของฉัน'],
  ['wishlist','Job Wishlist','งานที่สนใจ'],
  ['deadlines','Deadline Tracker','ติดตามวันหมดเขต'],
  ['calendar','Interview Calendar','ปฏิทินสอบ/สัมภาษณ์'],
  ['explorer','Career Explorer','สำรวจเส้นทางอาชีพ'],
  ['keywords','Job Search Keywords','คลังคำค้นหา'],
  ['channels','Job Search Channels','ช่องทางหางาน'],
  ['companies','Company Database','ฐานข้อมูลบริษัท'],
  ['profile','My Career Profile','โปรไฟล์ของฉัน'],
  ['tasks','Task Manager','งานที่ต้องทำ'],
  ['backup','Data Backup & Restore','สำรอง/กู้คืน · ตั้งค่า'],
  ['help','Help / User Guide','คู่มือการใช้งาน']
];
const ui = {
  view: 'dashboard', q: '',
  app: { q: '', status: '', col: '', orgType: '', cat: '', emp: '', sort: 'deadline', mode: Prefs.get('appMode', 'table'), limit: 100 },
  dl: { filter: 'active' },
  cal: { y: new Date().getFullYear(), m: new Date().getMonth() },
  car: { cat: 'all', q: '' }, kw: { cat: 'all', q: '' }, ch: { q: '', group: '' }, co: { q: '', type: '' },
  task: { filter: 'open', job: '' }, pendingImport: null
};

function toast(msg, err) {
  let w = $('#toasts'); if (!w) return;
  const t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : ''); t.textContent = msg; t.setAttribute('role', 'status');
  w.appendChild(t); setTimeout(() => t.remove(), err ? 7000 : 3200);
}

/* ---------- modal system (in-page; Artifact frames block confirm()) ---------- */
let modalStack = [];
function openModal({ title, body, foot, narrow, onMount, onClose, guard }) {
  const back = document.createElement('div'); back.className = 'modal-back';
  back.innerHTML = `<div class="modal ${narrow ? 'narrow' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-head"><h2>${esc(title)}</h2><button class="icon-btn" data-close aria-label="ปิด">✕</button></div><div class="modal-body">${body}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ''}</div>`;
  document.body.appendChild(back);
  const m = { el: back, onClose, guard };
  modalStack.push(m);
  const close = async (force) => { if (!force && m.guard && !(await m.guard())) return; back.remove(); modalStack = modalStack.filter(x => x !== m); if (m.onClose) m.onClose(); };
  m.close = close;
  back.addEventListener('mousedown', e => { if (e.target === back) close(); });
  back.querySelector('[data-close]').addEventListener('click', () => close());
  if (onMount) onMount(back.querySelector('.modal'), close);
  { const f = back.querySelector('input:not([type=hidden]):not([readonly]), select, textarea, button.primary'); if (f) try { f.focus({ preventScroll: true }); } catch (e) {} }
  return m;
}
function confirmBox(message, { ok = 'ยืนยัน', cancel = 'ยกเลิก', danger = false, title = 'ยืนยันการทำรายการ' } = {}) {
  return new Promise(res => {
    let decided = false;
    openModal({ title, narrow: true, body: `<div>${message}</div>`,
      foot: `<button class="btn" data-no>${esc(cancel)}</button><button class="btn ${danger ? 'danger' : 'primary'}" data-yes>${esc(ok)}</button>`,
      onMount: (el, close) => {
        el.querySelector('[data-yes]').onclick = () => { decided = true; res(true); close(true); };
        el.querySelector('[data-no]').onclick = () => { decided = true; res(false); close(true); };
      }, onClose: () => { if (!decided) res(false); } });
  });
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && modalStack.length) modalStack[modalStack.length - 1].close(); });

/* ---------- copy ---------- */
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); toast('คัดลอกแล้ว: ' + (t.length > 60 ? t.slice(0, 60) + '…' : t)); return true; }
  catch (e) {
    try { const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); if (ok) { toast('คัดลอกแล้ว'); return true; } } catch (e2) {}
    openModal({ title: 'คัดลอกด้วยตนเอง', narrow: true, body: `<p class="muted">เบราว์เซอร์ไม่อนุญาตให้คัดลอกอัตโนมัติ เลือกข้อความด้านล่างแล้วกดคัดลอก</p><textarea readonly style="min-height:90px">${esc(t)}</textarea>`, onMount: el => { const ta = el.querySelector('textarea'); ta.focus(); ta.select(); } });
    return false;
  }
}

/* ---------- file save: Artifact downloads capability → browser download → copy fallback ---------- */
async function saveFile(filename, content, mime) {
  if (ENV === 'artifact') {
    let cap = downloadsCap;
    if (!cap) { try { cap = await Promise.race([window.claude.use('downloads'), new Promise(r => setTimeout(() => r(null), 3000))]); downloadsCap = cap; } catch (e) { cap = null; } }
    if (cap) {
      try { const r = await cap.save({ filename, data: content }); return { ok: true, confirmed: r && r.status === 'saved', method: 'Claude download' }; }
      catch (e) { if (e && e.code === 'declined') return { ok: false, reason: 'ผู้ใช้ยกเลิกการบันทึกไฟล์' }; if (e && e.code === 'rate_limited') return { ok: false, reason: 'มีหน้าต่างบันทึกไฟล์เปิดอยู่แล้ว ลองอีกครั้ง' }; }
    }
    showCopyFallback(filename, content);
    return { ok: false, fallback: true, reason: 'Artifact นี้บันทึกไฟล์ไม่ได้ จึงแสดงข้อมูลให้คัดลอกแทน' };
  }
  try {
    const blob = new Blob([content], { type: mime || 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; a.style.display = 'none';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return { ok: true, confirmed: false, method: 'browser download' };
  } catch (e) {
    showCopyFallback(filename, content);
    return { ok: false, fallback: true, reason: 'ดาวน์โหลดไม่ได้: ' + (e && e.message || e) };
  }
}
function showCopyFallback(filename, content) {
  openModal({ title: 'บันทึกไฟล์ด้วยตนเอง: ' + filename, body: `<div class="note">สภาพแวดล้อมนี้ไม่อนุญาตให้ดาวน์โหลดไฟล์ <b>ข้อมูลยังไม่ได้ถูกบันทึกเป็นไฟล์</b> กด "คัดลอกทั้งหมด" แล้ววางลงในแอป Notes/Text Editor และบันทึกชื่อไฟล์เป็น <span class="mono">${esc(filename)}</span></div><textarea readonly style="min-height:260px" class="mono small">${esc(content)}</textarea>`,
    foot: `<button class="btn primary" data-copyall>คัดลอกทั้งหมด</button>`, onMount: el => { el.querySelector('[data-copyall]').onclick = () => copyText(content); } });
}

/* ---------- shell ---------- */
function shellHTML() {
  return `<div class="shell">
  <nav class="side" id="side" aria-label="เมนูหลัก">
    <div class="brand"><b>MY CAREER<br>COMMAND CENTER</b><span>Job Tracker & Career Explorer · IE</span></div>
    ${NAV.map(([id, en, th], i) => `<button class="nav-btn" data-act="go" data-v="${id}"><span class="ix">${pad(i + 1)}</span><span>${esc(en)}<br><span style="font-size:11px;opacity:.7">${esc(th)}</span></span><span class="ct" data-count="${id}"></span></button>`).join('')}
    <div class="side-foot">v${APP_VERSION} · schema ${SCHEMA_VERSION}<br><span id="envSide"></span></div>
  </nav>
  <div class="scrim" id="scrim" data-act="closeMenu"></div>
  <div class="main">
    <header class="topbar">
      <button class="btn menu-toggle" data-act="openMenu" aria-label="เปิดเมนู">☰</button>
      <div class="search-wrap"><input id="globalSearch" type="search" placeholder="ค้นหาทุกอย่าง: บริษัท ตำแหน่ง อาชีพ คำค้น งาน…" aria-label="ค้นหาทั้งระบบ"></div>
      <span class="env-tag" id="envTag"></span>
      <span class="save-pill" id="savePill" data-s="idle" role="status" aria-live="polite"><span class="dot"></span><span class="txt">…</span></span>
      <button class="btn primary" data-act="newJob">+ เพิ่มตำแหน่งงาน</button>
    </header>
    <main class="content" id="content"></main>
  </div></div>
  <nav class="bottom-nav" aria-label="เมนูด่วน">${[['dashboard','⌂','หน้าหลัก'],['applications','▤','ใบสมัคร'],['deadlines','⏱','หมดเขต'],['tasks','✓','งาน']].map(([v, i, l]) => `<button class="bn" data-act="go" data-v="${v}"><span class="bi" aria-hidden="true">${i}</span><span>${l}</span></button>`).join('')}<button class="bn" data-act="openMenu"><span class="bi" aria-hidden="true">☰</span><span>เมนู</span></button></nav>
  <div class="toast-wrap" id="toasts"></div>`;
}
function navCounts() {
  const c = { applications: state.jobs.length, wishlist: state.jobs.filter(j => ['wishlist','preparing'].includes(j.status)).length, tasks: state.tasks.filter(t => !t.done).length, companies: state.companies.length, explorer: state.careers.length, keywords: state.keywords.length, channels: state.channels.length };
  $$('[data-count]').forEach(el => { const v = c[el.dataset.count]; el.textContent = v != null ? v : ''; });
}
function applyTheme() { const t = state && state.settings.theme; const r = document.documentElement; if (t === 'light' || t === 'dark') r.setAttribute('data-theme', t); else r.removeAttribute('data-theme'); }
function render() {
  if (!state) return;
  applyTheme();
  const v = ui.view;
  $$('.nav-btn, .bn[data-v]').forEach(b => b.setAttribute('aria-current', b.dataset.v === v ? 'page' : 'false'));
  const fn = VIEWS[v] || VIEWS.dashboard;
  const el = $('#content');
  el.innerHTML = reminderBanner() + fn();
  $$('table.resp').forEach(t => { const hs = $$('thead th', t).map(h => h.textContent.replace(' ▾', '').trim()); $$('tbody tr', t).forEach(tr => Array.from(tr.children).forEach((td, i) => { td.dataset.label = hs[i] || ''; })); });
  if (AFTER[v]) AFTER[v]();
  navCounts(); paintSave();
}
function go(v, opts = {}) {
  ui.view = VIEWS[v] ? v : 'dashboard';
  Prefs.set('view', ui.view);
  try { if (location.hash !== '#' + ui.view) history.replaceState(null, '', '#' + ui.view); } catch (e) {}
  $('#side').classList.remove('open'); $('#scrim').classList.remove('open');
  render(); if (!opts.keepScroll) window.scrollTo(0, 0);
}
function reminderBanner() {
  if (ui.view === 'backup' && !state.meta.lastBackupAt && userRecordCount() === 0) return '';
  const days = Number(state.settings.backupReminderDays) || 7;
  const snooze = Prefs.get('snoozeUntil', 0);
  if (Date.now() < snooze) return '';
  let html = '';
  if (Store.kind === 'memory') html += `<div class="banner red"><div class="grow"><b>Storage Unavailable:</b> เบราว์เซอร์นี้ไม่อนุญาตให้เก็บข้อมูลถาวร (${esc(Store.error)}) ข้อมูลจะหายเมื่อปิดหน้า กรุณา Export JSON ก่อนปิด</div><button class="btn primary" data-act="backupJSON">Download Full Backup</button></div>`;
  if (userRecordCount() === 0) return html;
  if (!state.meta.lastBackupAt) html += `<div class="banner red"><div class="grow"><b>ยังไม่เคยสำรองข้อมูล</b> ข้อมูลอยู่ในเบราว์เซอร์นี้เท่านั้น ดาวน์โหลด JSON Backup แล้วเก็บใน iCloud Drive / Google Drive</div><button class="btn primary" data-act="backupJSON">Download Full Backup</button><button class="btn ghost sm" data-act="snooze">เตือนพรุ่งนี้</button></div>`;
  else {
    const since = Math.floor((Date.now() - new Date(state.meta.lastBackupAt)) / 86400000);
    if (since >= days) html += `<div class="banner"><div class="grow"><b>สำรองข้อมูลครั้งล่าสุด ${since} วันที่แล้ว</b> (${fmtDT(state.meta.lastBackupAt)}) ถึงเวลาสำรองข้อมูลอีกครั้ง</div><button class="btn primary" data-act="backupJSON">Download Full Backup</button><button class="btn ghost sm" data-act="snooze">เตือนพรุ่งนี้</button></div>`;
  }
  return html;
}

/* ---------- event delegation ---------- */
const ACTIONS = {};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const fn = ACTIONS[el.dataset.act]; if (!fn) { console.warn('no action', el.dataset.act); return; }
  e.preventDefault(); fn(el, e);
});
document.addEventListener('change', e => { const el = e.target.closest('[data-chg]'); if (el && CHANGES[el.dataset.chg]) CHANGES[el.dataset.chg](el, e); });
document.addEventListener('input', e => { const el = e.target.closest('[data-inp]'); if (el && INPUTS[el.dataset.inp]) INPUTS[el.dataset.inp](el, e); });
const CHANGES = {}, INPUTS = {};
function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
/* re-render but keep focus+caret in a search box */
function renderKeepFocus(id) { const el = document.getElementById(id); const pos = el ? el.selectionStart : null; render(); const n = document.getElementById(id); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } }

Object.assign(ACTIONS, {
  go: el => go(el.dataset.v),
  openMenu: () => { $('#side').classList.add('open'); $('#scrim').classList.add('open'); },
  closeMenu: () => { $('#side').classList.remove('open'); $('#scrim').classList.remove('open'); },
  snooze: () => { Prefs.set('snoozeUntil', Date.now() + 86400000); render(); },
  copy: el => copyText(el.dataset.text),
  newJob: el => openJobForm(null, el.dataset.prefill ? JSON.parse(el.dataset.prefill) : null),
  editJob: el => openJobForm(el.dataset.id),
  viewJob: el => openJobForm(el.dataset.id),
  delJob: async el => {
    const j = state.jobs.find(x => x.id === el.dataset.id); if (!j) return;
    const linked = state.tasks.filter(t => t.jobId === j.id).length;
    if (!(await confirmBox(`ลบ <b>${esc(j.position)}</b> ที่ <b>${esc(j.company)}</b> (${esc(j.jobCode)})?${linked ? `<br><span class="muted">งานที่ต้องทำ ${linked} รายการที่เชื่อมกับตำแหน่งนี้จะยังอยู่ แต่จะไม่เชื่อมกับตำแหน่งใด</span>` : ''}<br><br>การลบย้อนกลับไม่ได้ (ยกเว้นกู้จากไฟล์ Backup)`, { ok: 'ลบ', danger: true }))) return;
    state.jobs = state.jobs.filter(x => x.id !== j.id);
    state.tasks.forEach(t => { if (t.jobId === j.id) { t.jobId = ''; t.updatedAt = nowISO(); } });
    state.events.forEach(ev => { if (ev.jobId === j.id) { ev.jobId = ''; } });
    commit('ลบแล้ว: ' + j.jobCode);
  },
  dupJob: el => {
    const j = state.jobs.find(x => x.id === el.dataset.id); if (!j) return;
    const c = clone(j); c.id = uid('job'); state.meta.jobSeq++; c.jobCode = 'JOB-' + String(state.meta.jobSeq).padStart(4, '0');
    c.position = j.position + ' (สำเนา)'; c.status = 'wishlist'; c.statusHistory = [{ status: 'wishlist', at: nowISO() }]; c.dateApplied = ''; c.dateOffer = ''; c.createdAt = c.updatedAt = nowISO(); c.dateRecorded = todayISO(); c.isSample = false;
    state.jobs.push(c); commit('สร้างสำเนาแล้ว: ' + c.jobCode);
  },
  filterApps: el => { Object.assign(ui.app, { q: '', status: el.dataset.status || '', col: el.dataset.col || '', orgType: '', cat: el.dataset.cat || '', emp: '', stage: el.dataset.stage || '' }); go('applications'); },
  appMode: el => { ui.app.mode = el.dataset.mode; Prefs.set('appMode', ui.app.mode); render(); },
  appMore: () => { ui.app.limit += 100; render(); },
  sortApps: el => { ui.app.sort = el.dataset.sort; render(); },
  clearAppFilters: () => { Object.assign(ui.app, { q: '', status: '', col: '', orgType: '', cat: '', emp: '', stage: '' }); render(); },
  loadSamples: () => loadSampleData(),
  removeSamples: async () => {
    const n = state.jobs.filter(j => j.isSample).length + state.tasks.filter(t => t.isSample).length;
    if (!n) { toast('ไม่มีข้อมูลตัวอย่าง'); return; }
    if (!(await confirmBox(`ลบข้อมูลตัวอย่าง ${n} รายการ? (ข้อมูลที่คุณเพิ่มเองจะไม่ถูกลบ)`, { ok: 'ลบข้อมูลตัวอย่าง', danger: true }))) return;
    const ids = new Set(state.jobs.filter(j => j.isSample).map(j => j.id));
    state.jobs = state.jobs.filter(j => !j.isSample); state.tasks = state.tasks.filter(t => !t.isSample && !ids.has(t.jobId)); state.events = state.events.filter(e => !e.isSample);
    commit('ลบข้อมูลตัวอย่างแล้ว');
  }
});

/* ---------- job form ---------- */
function fieldInput(f, val, prefix = 'k') {
  const [k, label, type, , opts] = f;
  const v = val ?? '';
  const id = 'f_' + k;
  const attr = `id="${id}" data-${prefix}="${k}"`;
  let input;
  if (type === 'textarea') input = `<textarea ${attr}>${esc(v)}</textarea>`;
  else if (type === 'select') input = `<select ${attr}><option value="">— เลือก —</option>${(v && !opts.includes(v) ? [...opts, v] : opts).map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  else if (type === 'status') input = `<select ${attr}>${STATUSES.map((s, i) => `<option value="${s.id}" ${s.id === (v || 'wishlist') ? 'selected' : ''}>${i + 1}. ${esc(s.th)} (${esc(s.en)})</option>`).join('')}</select>`;
  else if (type === 'catselect') input = `<select ${attr}><option value="">— ไม่ระบุ —</option>${CAREER_CATS.map(c => `<option value="${c.id}" ${c.id === v ? 'selected' : ''}>${esc(c.th)} · ${esc(c.en)}</option>`).join('')}</select>`;
  else if (type === 'company') input = `<input type="text" ${attr} value="${esc(v)}" list="companyList" autocomplete="off">`;
  else input = `<input type="${type === 'number' ? 'number' : type === 'date' ? 'date' : type === 'url' ? 'url' : 'text'}" ${attr} value="${esc(v)}" ${type === 'url' ? 'placeholder="https://…"' : ''}>`;
  return `<label class="f ${type === 'textarea' ? 'wide' : ''}" for="${id}"><span>${esc(label)}</span>${input}</label>`;
}
function openJobForm(id, prefill) {
  const existing = id ? state.jobs.find(j => j.id === id) : null;
  const j = existing ? clone(existing) : { status: 'wishlist', dateRecorded: todayISO(), dateFound: todayISO(), docs: {}, fit: {}, followUps: [], statusHistory: [], country: 'ประเทศไทย', level: 'New Graduate / Fresh Graduate', ...(prefill || {}) };
  let dirty = false;
  const secHTML = sec => {
    if (sec === 'docs') return `<div class="checks">${DOCS.map(([k, l]) => `<label><input type="checkbox" data-doc="${k}" ${j.docs[k] ? 'checked' : ''}> ${esc(l)}</label>`).join('')}</div><div class="fgrid">${JOB_FIELDS.filter(f => f[3] === 'docs').map(f => fieldInput(f, j[f[0]])).join('')}</div><p class="small muted">เลือกเอกสารที่ <b>เตรียมเสร็จแล้ว</b> สำหรับตำแหน่งนี้</p>`;
    if (sec === 'fit') return `<div class="note">ให้คะแนนแต่ละเกณฑ์ตามข้อมูลในประกาศและตัวคุณ <b>คะแนนความเหมาะสม ≠ โอกาสได้งาน</b> ระบบไม่คำนวณเปอร์เซ็นต์โอกาสได้งาน เพราะไม่มีข้อมูลรองรับ</div>
      <div style="display:flex;flex-direction:column;gap:8px">${FIT_CRITERIA.map(([k, l, max]) => `<div class="fit-row"><span>${esc(l)} <span class="faint">(${max})</span></span><input type="range" min="0" max="${max}" step="1" value="${j.fit[k] === '' || j.fit[k] == null ? 0 : j.fit[k]}" data-fit="${k}" data-set="${j.fit[k] === '' || j.fit[k] == null ? '0' : '1'}" aria-label="${esc(l)}"><span class="mono" data-fitv="${k}">${j.fit[k] === '' || j.fit[k] == null ? '—' : j.fit[k]}/${max}</span></div>`).join('')}</div>
      <div class="row"><div><div class="small muted">คะแนนรวม</div><div class="score-big" id="fitTotal">—</div></div><div id="fitRec"></div><button class="btn sm" data-fitreset>ล้างคะแนน</button></div>
      <div id="fitAuto" class="small"></div>
      <div class="fgrid">${JOB_FIELDS.filter(f => f[3] === 'fit').map(f => fieldInput(f, j[f[0]])).join('')}</div>`;
    if (sec === 'log') return `<div class="panel-head"><h3>บันทึกการ Follow-up</h3></div><div id="fuList"></div>
      <div class="fgrid"><label class="f"><span>วันที่</span><input type="date" id="fuDate" value="${todayISO()}"></label><label class="f"><span>ช่องทาง</span><input type="text" id="fuCh" placeholder="อีเมล / โทร / LinkedIn"></label><label class="f wide"><span>รายละเอียด</span><input type="text" id="fuNote"></label></div><div><button class="btn sm" data-fuadd>+ เพิ่มบันทึก Follow-up</button></div>
      <h3>ประวัติสถานะ</h3><div class="small">${(j.statusHistory || []).length ? j.statusHistory.map(h => `<div>${fmtDT(h.at)} → ${statusPill(h.status)}</div>`).join('') : '<span class="muted">ยังไม่มีประวัติ</span>'}</div>`;
    const extra = sec === 'app' ? `<div class="note" id="dlNote"></div>` : sec === 'qual' && typeof reqPanelHTML === 'function' ? reqPanelHTML(j) : '';
    return `${extra}<div class="fgrid">${JOB_FIELDS.filter(f => f[3] === sec).map(f => fieldInput(f, j[f[0]])).join('')}</div>`;
  };
  const body = `<div class="row small muted">${existing ? `<span class="mono">${esc(j.jobCode)}</span> · สร้าง ${fmtDT(j.createdAt)} · แก้ไขล่าสุด ${fmtDT(j.updatedAt)}` : 'รายการใหม่ (Job ID จะสร้างอัตโนมัติเมื่อบันทึก)'}${j.isSample ? ' · <span class="pill yellow">ข้อมูลตัวอย่าง</span>' : ''}</div>
    <div class="tabs" role="tablist">${JOB_SECTIONS.map(([s, l], i) => `<button class="tab" role="tab" data-tab="${s}" aria-selected="${i === 0}">${esc(l)}</button>`).join('')}</div>
    ${JOB_SECTIONS.map(([s], i) => `<section data-sec="${s}" ${i ? 'hidden' : ''}>${secHTML(s)}</section>`).join('')}
    <datalist id="companyList">${[...new Set(state.companies.map(c => c.name))].map(n => `<option value="${esc(n)}">`).join('')}</datalist>
    <div id="formErr" class="banner red" hidden></div>`;
  openModal({
    title: existing ? 'แก้ไขตำแหน่งงาน' : 'เพิ่มตำแหน่งงานใหม่', body,
    foot: `${existing ? `<button class="btn danger" data-del style="margin-right:auto">ลบ</button>` : ''}<button class="btn" data-cancel>ยกเลิก</button><button class="btn primary" data-save>บันทึก</button>`,
    guard: async () => !dirty || await confirmBox('มีการแก้ไขที่ยังไม่ได้บันทึก ต้องการปิดโดยไม่บันทึก?', { ok: 'ปิดโดยไม่บันทึก', danger: true }),
    onMount: (el, close) => {
      el.addEventListener('input', () => { dirty = true; });
      el.addEventListener('change', () => { dirty = true; });
      if (typeof bindReqPanel === 'function') bindReqPanel(el, j, () => { dirty = true; });
      $$('[data-tab]', el).forEach(t => t.onclick = () => { $$('[data-tab]', el).forEach(x => x.setAttribute('aria-selected', x === t)); $$('[data-sec]', el).forEach(s => s.hidden = s.dataset.sec !== t.dataset.tab); });
      const paintFit = () => {
        const fit = {}; $$('[data-fit]', el).forEach(r => { fit[r.dataset.fit] = r.dataset.set === '1' ? Number(r.value) : ''; const mx = FIT_CRITERIA.find(c => c[0] === r.dataset.fit)[2]; $(`[data-fitv="${r.dataset.fit}"]`, el).textContent = (r.dataset.set === '1' ? r.value : '—') + '/' + mx; });
        const t = fitTotal({ fit }); $('#fitTotal', el).textContent = t == null ? '—' : t + '/100';
        const [rec, col] = fitRecommendation(t); $('#fitRec', el).innerHTML = `<span class="pill ${col}">${esc(rec)}</span><div class="small muted">คำแนะนำคิดจากคะแนนที่คุณให้เอง</div>`;
        const strong = FIT_CRITERIA.filter(([k, , m]) => fit[k] !== '' && fit[k] >= m * 0.8).map(c => c[1]);
        const weak = FIT_CRITERIA.filter(([k, , m]) => fit[k] !== '' && fit[k] <= m * 0.4).map(c => c[1]);
        $('#fitAuto', el).innerHTML = t == null ? '' : `<b>จากคะแนน:</b> จุดแข็ง ${strong.length ? strong.map(esc).join(', ') : '—'} · จุดอ่อน ${weak.length ? weak.map(esc).join(', ') : '—'}`;
        return fit;
      };
      $$('[data-fit]', el).forEach(r => r.addEventListener('input', () => { r.dataset.set = '1'; paintFit(); }));
      $('[data-fitreset]', el).onclick = () => { $$('[data-fit]', el).forEach(r => { r.value = 0; r.dataset.set = '0'; }); paintFit(); dirty = true; };
      paintFit();
      const paintDl = () => { const d = $('#f_deadline', el).value; const info = deadlineInfo({ deadline: d }); $('#dlNote', el).innerHTML = `จำนวนวันที่เหลือก่อนหมดเขต: <span class="pill ${info.color}">${esc(info.label)}</span> <span class="faint">(คำนวณจากวันที่ปัจจุบัน ${fmtD(todayISO())})</span>`; };
      $('#f_deadline', el).addEventListener('input', paintDl); paintDl();
      const fus = clone(j.followUps || []);
      const paintFu = () => { $('#fuList', el).innerHTML = fus.length ? fus.map((f, i) => `<div class="row small" style="padding:4px 0;border-bottom:1px solid var(--line)"><span class="mono">${fmtD(f.date)}</span><b>${esc(f.channel)}</b><span class="grow">${esc(f.note)}</span><button class="icon-btn" data-fudel="${i}" aria-label="ลบ">✕</button></div>`).join('') : '<div class="muted small">ยังไม่มีบันทึก</div>'; $$('[data-fudel]', el).forEach(b => b.onclick = () => { fus.splice(+b.dataset.fudel, 1); dirty = true; paintFu(); }); };
      paintFu();
      $('[data-fuadd]', el).onclick = () => { const date = $('#fuDate', el).value; if (!parseD(date)) { toast('กรุณาระบุวันที่ Follow-up', true); return; } fus.push({ id: uid('fu'), date, channel: $('#fuCh', el).value.trim(), note: $('#fuNote', el).value.trim() }); $('#fuNote', el).value = ''; dirty = true; paintFu(); };
      $('[data-cancel]', el).onclick = () => close();
      if (existing) $('[data-del]', el).onclick = async () => { dirty = false; await close(true); ACTIONS.delJob({ dataset: { id: existing.id } }); };
      $('[data-save]', el).onclick = async () => {
        const rec = { ...j };
        $$('[data-k]', el).forEach(i => { rec[i.dataset.k] = i.value.trim(); });
        rec.docs = {}; $$('[data-doc]', el).forEach(c => { if (c.checked) rec.docs[c.dataset.doc] = true; });
        rec.fit = paintFit();
        rec.followUps = fus;
        if (fus.length) { const last = fus.map(f => f.date).filter(parseD).sort().pop(); if (last && (!rec.lastFollowUpDate || last > rec.lastFollowUpDate)) rec.lastFollowUpDate = last; }
        const errs = [];
        if (!rec.company) errs.push('กรุณาระบุชื่อบริษัท'); if (!rec.position) errs.push('กรุณาระบุชื่อตำแหน่ง');
        DATE_FIELDS.forEach(k => { if (rec[k] && !parseD(rec[k])) errs.push('วันที่ไม่ถูกต้อง: ' + JOB_FIELDS.find(f => f[0] === k)[1]); });
        URL_FIELDS.forEach(k => { if (rec[k] && !/^https?:\/\//i.test(rec[k])) errs.push('ลิงก์ต้องขึ้นต้นด้วย https:// : ' + JOB_FIELDS.find(f => f[0] === k)[1]); });
        if (rec.salaryExpected && isNaN(Number(rec.salaryExpected))) errs.push('เงินเดือนที่คาดหวังต้องเป็นตัวเลข');
        if (rec.dateOpen && rec.deadline && parseD(rec.dateOpen) && parseD(rec.deadline) && rec.deadline < rec.dateOpen) errs.push('วันหมดเขตอยู่ก่อนวันเปิดรับสมัคร');
        const eb = $('#formErr', el);
        if (errs.length) { eb.hidden = false; eb.innerHTML = '<div>' + errs.map(esc).join('<br>') + '</div>'; eb.scrollIntoView({ block: 'nearest' }); return; }
        if (!existing) {
          const dupe = state.jobs.find(x => norm(x.company) === norm(rec.company) && norm(x.position) === norm(rec.position));
          if (dupe && !(await confirmBox(`มีตำแหน่ง <b>${esc(rec.position)}</b> ที่ <b>${esc(rec.company)}</b> อยู่แล้ว (${esc(dupe.jobCode)}) ต้องการเพิ่มซ้ำหรือไม่?`, { ok: 'เพิ่มซ้ำ' }))) return;
        }
        applyStatusSideEffects(rec, existing ? existing.status : null);
        rec.updatedAt = nowISO();
        if (existing) { Object.assign(existing, rec); }
        else { rec.id = uid('job'); state.meta.jobSeq = (state.meta.jobSeq || 0) + 1; rec.jobCode = 'JOB-' + String(state.meta.jobSeq).padStart(4, '0'); rec.createdAt = rec.updatedAt; if (!rec.dateRecorded) rec.dateRecorded = todayISO(); state.jobs.push(rec); }
        ensureCompany(rec);
        dirty = false; await close(true);
        commit(existing ? 'บันทึกการแก้ไขแล้ว: ' + rec.jobCode : 'เพิ่มแล้ว: ' + rec.jobCode);
      };
    }
  });
}
function applyStatusSideEffects(rec, prevStatus) {
  if (!Array.isArray(rec.statusHistory)) rec.statusHistory = [];
  if (rec.status !== prevStatus) rec.statusHistory.push({ status: rec.status, at: nowISO() });
  const r = STATUS[rec.status]?.rank ?? 0;
  if (r >= 2 && !rec.dateApplied) rec.dateApplied = todayISO();
  if (['offer','negotiation','accepted','declined'].includes(rec.status) && !rec.dateOffer) rec.dateOffer = todayISO();
}
function setJobStatus(id, status) {
  const j = state.jobs.find(x => x.id === id); if (!j || !STATUS[status] || j.status === status) return;
  const prev = j.status; j.status = status; applyStatusSideEffects(j, prev); j.updatedAt = nowISO();
  commit(`${j.jobCode}: ${STATUS[prev].th} → ${STATUS[status].th}`);
}
function ensureCompany(rec) {
  if (!rec.company) return;
  if (state.companies.some(c => norm(c.name) === norm(rec.company))) return;
  const typeMap = { 'บริษัทอื่น ๆ': 'บริษัทอื่น ๆ' };
  state.companies.push({ id: uid('co'), name: rec.company, origin: '', type: typeMap[rec.orgType] || rec.orgType || '', industry: rec.industry || '', province: rec.location || '', businessType: '', roles: rec.position, careerUrl: '', linkedin: '', facebook: '', note: 'สร้างอัตโนมัติจากรายการสมัครงาน', builtin: false, createdAt: nowISO(), updatedAt: nowISO() });
}
CHANGES.jobStatus = el => setJobStatus(el.dataset.id, el.value);

/* ---------- generic record editor (companies, careers, channels, keywords, tasks, events) ---------- */
const REC_FIELDS = {
  companies: [['name','ชื่อบริษัท *','text'],['origin','ประเทศต้นกำเนิด','text'],['type','ประเภทบริษัท','select',COMPANY_TYPES],['industry','Industry','text'],['province','จังหวัดที่ตั้ง','text'],['businessType','ประเภทธุรกิจ','text'],['roles','ตำแหน่งที่ IE มีโอกาสสมัคร','textarea'],['careerUrl','Career Website','url'],['linkedin','LinkedIn','url'],['facebook','Facebook','url'],['note','หมายเหตุ','textarea']],
  careers: [['title','ชื่อตำแหน่ง/อาชีพ *','text'],['th','ชื่อภาษาไทย','text'],['cat','หมวด','catselect'],['ieFit','ความเข้ากับวุฒิ IE','select',['✓','+','★']],['desc','ทำอะไรจริงในแต่ละวัน','textarea'],['skills','ทักษะ/เครื่องมือหลัก','textarea'],['keywords','คำค้นหาที่แนะนำ','textarea'],['govElig','คุณสมบัติวุฒิ (สำหรับภาครัฐ)','govselect'],['govSource','ลิงก์ประกาศที่ใช้ยืนยัน','url'],['govChecked','วันที่ตรวจสอบประกาศ','date'],['notes','หมายเหตุ','textarea']],
  channels: [['name','ชื่อแพลตฟอร์ม *','text'],['url','URL','url'],['group','กลุ่มช่องทาง','text'],['jobTypes','ประเภทงาน','text'],['companyTypes','ประเภทบริษัท','text'],['keywords','Keyword ที่ควรค้นหา','text'],['how','วิธีค้นหา','textarea'],['note','หมายเหตุ','textarea'],['urlChecked','วันที่ตรวจสอบ URL','date']],
  keywords: [['text','คำค้นหา *','text'],['group','กลุ่ม/อาชีพ *','text'],['cat','หมวด','catselect'],['lang','ภาษา','select',['TH','EN']]],
  tasks: [['title','ชื่องาน *','text'],['jobId','เชื่อมกับตำแหน่งงาน','jobselect'],['due','วันครบกำหนด','date'],['priority','ความสำคัญ','prioselect'],['note','รายละเอียด','textarea']],
  events: [['title','หัวข้อ *','text'],['date','วันที่ *','date'],['time','เวลา','text'],['jobId','เชื่อมกับตำแหน่งงาน','jobselect'],['note','รายละเอียด','textarea']]
};
const REC_TITLES = { companies: 'บริษัท', careers: 'อาชีพ', channels: 'ช่องทางหางาน', keywords: 'คำค้นหา', tasks: 'งานที่ต้องทำ', events: 'นัดหมาย' };
function recInput([k, label, type, opts], v) {
  v = v ?? ''; const id = 'r_' + k; const a = `id="${id}" data-r="${k}"`;
  let i;
  if (type === 'textarea') i = `<textarea ${a}>${esc(v)}</textarea>`;
  else if (type === 'select') i = `<select ${a}><option value="">—</option>${(v && !opts.includes(v) ? [...opts, v] : opts).map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  else if (type === 'catselect') i = `<select ${a}>${CAREER_CATS.map(c => `<option value="${c.id}" ${c.id === v ? 'selected' : ''}>${esc(c.th)}</option>`).join('')}</select>`;
  else if (type === 'govselect') i = `<select ${a}><option value="">ไม่ใช่ตำแหน่งภาครัฐ</option>${Object.entries(GOV_ELIG).map(([c, l]) => `<option value="${c}" ${c === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  else if (type === 'prioselect') i = `<select ${a}>${PRIORITIES.map(([c, l]) => `<option value="${c}" ${c === (v || 'medium') ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  else if (type === 'jobselect') i = `<select ${a}><option value="">— ไม่เชื่อม —</option>${state.jobs.map(j => `<option value="${j.id}" ${j.id === v ? 'selected' : ''}>${esc(j.jobCode + ' · ' + j.company + ' · ' + j.position)}</option>`).join('')}</select>`;
  else i = `<input type="${type === 'date' ? 'date' : type === 'url' ? 'url' : 'text'}" ${a} value="${esc(v)}" ${type === 'url' ? 'placeholder="https://… (เว้นว่างถ้าไม่ทราบแน่นอน)"' : ''}>`;
  return `<label class="f ${type === 'textarea' ? 'wide' : ''}" for="${id}"><span>${esc(label)}</span>${i}</label>`;
}
function editRecord(coll, id, prefill) {
  const ex = id ? state[coll].find(r => r.id === id) : null;
  const r = ex ? clone(ex) : { ...(prefill || {}) };
  const fields = REC_FIELDS[coll];
  const extraNote = coll === 'careers' ? `<div class="note">สำหรับตำแหน่งภาครัฐ: ให้เลือก "รับ IE โดยตรง / วิศวกรรมทุกสาขา / ทุกสาขา" <b>เฉพาะเมื่อมีประกาศจริงยืนยัน</b> และใส่ลิงก์ประกาศพร้อมวันที่ตรวจสอบ</div>` : (coll === 'channels' || coll === 'companies') ? `<div class="note">ใส่เฉพาะ URL ที่ตรวจสอบแล้วว่าเป็นเว็บไซต์ทางการ ถ้าไม่แน่ใจให้เว้นว่าง</div>` : '';
  openModal({
    title: (ex ? 'แก้ไข' : 'เพิ่ม') + REC_TITLES[coll], narrow: fields.length < 6,
    body: `${extraNote}<div class="fgrid">${fields.map(f => recInput(f, r[f[0]])).join('')}</div><div id="recErr" class="banner red" hidden></div>`,
    foot: `${ex ? `<button class="btn danger" data-del style="margin-right:auto">ลบ</button>` : ''}<button class="btn" data-cancel>ยกเลิก</button><button class="btn primary" data-save>บันทึก</button>`,
    onMount: (el, close) => {
      $('[data-cancel]', el).onclick = () => close();
      if (ex) $('[data-del]', el).onclick = async () => { await close(true); deleteRecord(coll, ex.id); };
      $('[data-save]', el).onclick = async () => {
        const rec = { ...r }; $$('[data-r]', el).forEach(i => rec[i.dataset.r] = i.value.trim());
        const errs = [];
        fields.forEach(([k, l, t]) => { if (l.endsWith('*') && !rec[k]) errs.push('กรุณากรอก ' + l.replace(' *', '')); if (t === 'url' && rec[k] && !/^https?:\/\//i.test(rec[k])) errs.push('ลิงก์ต้องขึ้นต้นด้วย https:// : ' + l); if (t === 'date' && rec[k] && !parseD(rec[k])) errs.push('วันที่ไม่ถูกต้อง: ' + l); });
        if (coll === 'careers' && rec.govElig && rec.govElig !== 'unverified' && !rec.govSource) errs.push('การยืนยันคุณสมบัติภาครัฐต้องมีลิงก์ประกาศอ้างอิง (หรือเลือก "ยังไม่ยืนยัน")');
        if (!ex) { const key = coll === 'keywords' ? 'text' : coll === 'tasks' || coll === 'events' ? null : coll === 'careers' ? 'title' : 'name'; if (key && state[coll].some(x => norm(x[key]) === norm(rec[key]))) errs.push(`มี "${rec[key]}" อยู่แล้ว`); }
        if (errs.length) { const b = $('#recErr', el); b.hidden = false; b.innerHTML = '<div>' + errs.map(esc).join('<br>') + '</div>'; return; }
        rec.updatedAt = nowISO();
        if (ex) Object.assign(ex, rec); else { rec.id = uid(coll.slice(0, 3)); rec.createdAt = rec.updatedAt; rec.builtin = false; if (coll === 'tasks') rec.done = false; state[coll].push(rec); }
        await close(true); commit(`บันทึก${REC_TITLES[coll]}แล้ว`);
      };
    }
  });
}
async function deleteRecord(coll, id) {
  const r = state[coll].find(x => x.id === id); if (!r) return;
  const name = r.name || r.title || r.text || '';
  if (!(await confirmBox(`ลบ${REC_TITLES[coll]} <b>${esc(name)}</b>?${r.builtin ? '<br><span class="muted">รายการนี้เป็นข้อมูลอ้างอิงที่มากับระบบ ลบแล้วจะไม่กลับมาอัตโนมัติ</span>' : ''}`, { ok: 'ลบ', danger: true }))) return;
  state[coll] = state[coll].filter(x => x.id !== id);
  commit(`ลบ${REC_TITLES[coll]}แล้ว`);
}
Object.assign(ACTIONS, {
  addRec: el => editRecord(el.dataset.coll, null, el.dataset.prefill ? JSON.parse(el.dataset.prefill) : null),
  editRec: el => editRecord(el.dataset.coll, el.dataset.id),
  delRec: el => deleteRecord(el.dataset.coll, el.dataset.id)
});

/* ---------- sample data (clearly marked, fictional, never presented as real postings) ---------- */
function loadSampleData() {
  if (state.jobs.some(j => j.isSample)) { toast('มีข้อมูลตัวอย่างอยู่แล้ว'); return; }
  const add = n => isoDate(new Date(Date.now() + n * 86400000));
  const mk = (company, position, cat, orgType, status, extra) => {
    state.meta.jobSeq = (state.meta.jobSeq || 0) + 1;
    const t = nowISO();
    const j = { id: uid('job'), jobCode: 'JOB-' + String(state.meta.jobSeq).padStart(4, '0'), isSample: true, company, position, careerCategory: cat, orgType, employmentType: 'Full-time', location: 'ชลบุรี', country: 'ประเทศไทย', workMode: 'On-site', status: 'wishlist', dateRecorded: todayISO(), dateFound: add(-10), docs: {}, fit: {}, followUps: [], statusHistory: [], notes: 'ข้อมูลตัวอย่างสำหรับทดลองระบบ ไม่ใช่ประกาศงานจริง', createdAt: t, updatedAt: t, ...extra };
    const target = status; j.status = 'wishlist'; j.statusHistory.push({ status: 'wishlist', at: t });
    if (target !== 'wishlist') { j.status = target; applyStatusSideEffects(j, 'wishlist'); }
    state.jobs.push(j); return j;
  };
  mk('[ตัวอย่าง] บริษัท A ยานยนต์ จำกัด', 'Industrial Engineer', 'eng', 'บริษัทญี่ปุ่น', 'wishlist', { deadline: add(2), fit: { degree: 20, skills: 16, growth: 10, pay: 10, interest: 11, env: 6, lang: 3 } });
  mk('[ตัวอย่าง] บริษัท B อิเล็กทรอนิกส์', 'Process Engineer', 'eng', 'บริษัทจีน', 'preparing', { deadline: add(6), location: 'ระยอง' });
  mk('[ตัวอย่าง] ธนาคาร C', 'Data Analyst', 'data', 'บริษัทไทย', 'applied', { deadline: add(12), location: 'กรุงเทพฯ', workMode: 'Hybrid', dateApplied: add(-3) });
  mk('[ตัวอย่าง] บริษัท D ที่ปรึกษา', 'Business Analyst', 'biz', 'บริษัทยุโรป', 'hr_interview', { deadline: add(-2), location: 'กรุงเทพฯ', dateApplied: add(-14), dateInterview: add(4) });
  mk('[ตัวอย่าง] รัฐวิสาหกิจ E', 'วิศวกร (ตัวอย่าง)', 'gov', 'รัฐวิสาหกิจ', 'wishlist', { location: 'สงขลา', reqMajor: 'ยังไม่ยืนยัน ต้องตรวจประกาศจริง' });
  const j1 = state.jobs.filter(j => j.isSample)[0];
  [['แก้ไข Resume', 'high', add(1)], ['ศึกษาข้อมูลบริษัท', 'medium', add(3)], ['ส่งอีเมล Follow-up', 'low', add(7)]].forEach(([title, priority, due]) => state.tasks.push({ id: uid('tas'), title, priority, due, jobId: j1.id, done: false, note: 'ตัวอย่าง', isSample: true, createdAt: nowISO(), updatedAt: nowISO() }));
  commit('เพิ่มข้อมูลตัวอย่าง 5 ตำแหน่ง + 3 งาน (ทำเครื่องหมาย [ตัวอย่าง])');
}
