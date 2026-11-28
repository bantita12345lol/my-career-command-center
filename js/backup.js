/* ===== BACKUP, RESTORE, CSV, STANDALONE ===== */
const DATA_KEYS = ['jobs','tasks','events','careers','keywords','channels','companies','profile','settings','customCategories','backupHistory','meta'];
function countsOf(d) { return { jobs: (d.jobs || []).length, companies: (d.companies || []).length, careers: (d.careers || []).length, keywords: (d.keywords || []).length, channels: (d.channels || []).length, tasks: (d.tasks || []).length, events: (d.events || []).length }; }
const COUNT_LABEL = { jobs: 'ตำแหน่งงาน', companies: 'บริษัท', careers: 'อาชีพ', keywords: 'คำค้นหา', channels: 'ช่องทาง', tasks: 'งานที่ต้องทำ', events: 'นัดหมาย' };
function buildBackup() {
  const data = {}; DATA_KEYS.forEach(k => data[k] = clone(state[k]));
  const payload = JSON.stringify(data);
  return { app: APP_NAME, appId: APP_ID, appVersion: APP_VERSION, backupVersion: BACKUP_VERSION, schemaVersion: SCHEMA_VERSION, exportDate: nowISO(), exportedFrom: ENV_LABEL[ENV], counts: countsOf(data), totalRecords: totalRecords(data), checksum: hashStr(payload), note: 'Follow-up records, documents checklist, job-fit scores and status history are stored inside each job. Restore with Import JSON Backup.', data };
}
function stamp() { return todayISO(); }
async function exportFullBackup() {
  const b = buildBackup(); const json = JSON.stringify(b, null, 2); const filename = `MyCareer_Backup_${stamp()}.json`;
  const r = await saveFile(filename, json, 'application/json');
  const status = r.ok ? (r.confirmed ? 'บันทึกแล้ว (ยืนยันจากระบบ)' : 'ส่งไฟล์ให้เบราว์เซอร์ดาวน์โหลดแล้ว') : (r.fallback ? 'แสดงให้คัดลอก (ยังไม่เป็นไฟล์)' : 'ไม่สำเร็จ: ' + (r.reason || ''));
  state.backupHistory.unshift({ id: uid('bak'), type: 'export', at: nowISO(), filename, records: b.totalRecords, bytes: new Blob([json]).size, version: BACKUP_VERSION + ' / schema ' + SCHEMA_VERSION, status, env: ENV_LABEL[ENV], ok: !!r.ok });
  state.backupHistory = state.backupHistory.slice(0, 50);
  if (r.ok) { state.meta.lastBackupAt = nowISO(); }
  scheduleSave(); render();
  if (r.ok) toast(r.confirmed ? 'บันทึกไฟล์ Backup แล้ว: ' + filename : 'เริ่มดาวน์โหลด ' + filename + ' แล้ว ตรวจสอบในโฟลเดอร์ดาวน์โหลด');
  else if (!r.fallback) toast('ยังไม่ได้บันทึกไฟล์: ' + (r.reason || ''), true);
  return r;
}
function csvCell(v) { if (v == null) v = ''; if (typeof v === 'object') v = JSON.stringify(v); v = String(v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
function toCSV(rows, cols) { return '﻿' + [cols.map(c => csvCell(c[1])).join(','), ...rows.map(r => cols.map(c => csvCell(typeof c[0] === 'function' ? c[0](r) : r[c[0]])).join(','))].join('\r\n'); }
const CSV_DEF = {
  jobs: () => [state.jobs, [['jobCode','Job ID'], ...JOB_FIELDS.filter(f => f[0] !== 'status').map(f => [f[0], f[1].replace(' *', '')]), [r => STATUS[r.status]?.th, 'สถานะ'], [r => STATUS[r.status]?.en, 'Status'], [r => { const d = daysUntil(r.deadline); return d == null ? 'ไม่ระบุ' : d; }, 'จำนวนวันที่เหลือ'], [r => fitTotal(r) ?? '', 'คะแนนความเหมาะสม (0-100)'], [r => DOCS.filter(([k]) => r.docs && r.docs[k]).map(d => d[1]).join('; '), 'เอกสารที่พร้อม'], [r => (r.followUps || []).map(f => `${f.date} ${f.channel} ${f.note}`).join(' | '), 'บันทึก Follow-up'], [r => r.isSample ? 'ตัวอย่าง' : '', 'ข้อมูลตัวอย่าง'], ['createdAt','สร้างเมื่อ'], ['updatedAt','แก้ไขล่าสุด'], ['id','Record ID']], 'Applications'],
  companies: () => [state.companies, [['name','ชื่อบริษัท'],['origin','ประเทศต้นกำเนิด'],['type','ประเภทบริษัท'],['industry','Industry'],['province','จังหวัด'],['businessType','ประเภทธุรกิจ'],['roles','ตำแหน่งที่ IE มีโอกาสสมัคร'],['careerUrl','Career Website'],['linkedin','LinkedIn'],['facebook','Facebook'],['note','หมายเหตุ'],[r => r.builtin ? 'ข้อมูลอ้างอิงในระบบ' : 'เพิ่มเอง','แหล่งข้อมูล'],['id','Record ID']], 'Companies'],
  keywords: () => [state.keywords, [['text','Keyword'],['group','กลุ่ม'],[r => catLabel(r.cat),'หมวด'],['lang','ภาษา'],['id','Record ID']], 'Keywords'],
  tasks: () => [state.tasks, [['title','งาน'],[r => { const j = state.jobs.find(x => x.id === r.jobId); return j ? j.jobCode + ' ' + j.company + ' - ' + j.position : ''; }, 'ตำแหน่งงาน'],['due','วันครบกำหนด'],[r => (PRIORITIES.find(p => p[0] === r.priority) || PRIORITIES[1])[1], 'ความสำคัญ'],[r => r.done ? 'เสร็จแล้ว' : 'ยังไม่เสร็จ','สถานะ'],['note','รายละเอียด'],['id','Record ID']], 'Tasks'],
  careers: () => [state.careers, [['title','อาชีพ'],['th','ชื่อไทย'],[r => catLabel(r.cat),'หมวด'],['ieFit','IE fit'],['desc','ทำอะไร'],['skills','ทักษะ'],[r => r.govElig ? GOV_ELIG[r.govElig] : '','คุณสมบัติภาครัฐ'],['govSource','ประกาศอ้างอิง'],['govChecked','วันที่ตรวจสอบ'],['id','Record ID']], 'Careers'],
  channels: () => [state.channels, [['name','แพลตฟอร์ม'],['url','URL'],['urlChecked','วันที่ตรวจสอบ URL'],['group','กลุ่ม'],['jobTypes','ประเภทงาน'],['companyTypes','ประเภทบริษัท'],['keywords','Keyword'],['how','วิธีค้นหา'],['note','หมายเหตุ'],['id','Record ID']], 'Channels']
};
async function exportCSV(what) {
  const [rows, cols, name] = CSV_DEF[what]();
  const csv = toCSV(rows, cols); const filename = `MyCareer_${name}_${stamp()}.csv`;
  const r = await saveFile(filename, csv, 'text/csv;charset=utf-8');
  state.backupHistory.unshift({ id: uid('bak'), type: 'csv', at: nowISO(), filename, records: rows.length, bytes: new Blob([csv]).size, version: 'CSV', status: r.ok ? (r.confirmed ? 'บันทึกแล้ว (ยืนยันจากระบบ)' : 'ส่งไฟล์ให้เบราว์เซอร์ดาวน์โหลดแล้ว') : (r.fallback ? 'แสดงให้คัดลอก' : 'ไม่สำเร็จ'), env: ENV_LABEL[ENV], ok: !!r.ok });
  scheduleSave(); render(); if (r.ok) toast(`Export ${rows.length} แถว: ${filename}`);
}
async function appSource() {
  const se = $('#app-style'), me = $('#app-main');
  if (se && me) return { css: se.textContent, js: me.textContent };
  // PWA build: styles/scripts are separate files; fetch them (served from the service-worker cache when offline)
  const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.text(); });
  const css = (await Promise.all($$('link[data-app-style]').map(l => get(l.href)))).join('\n');
  const js = (await Promise.all($$('script[data-app]').map(s => get(s.src)))).join('\n');
  return { css, js };
}
async function standaloneHTML() {
  const { css, js } = await appSource();
  const S = '<' + 'script', SE = '<' + '/script>', ST = '<' + 'style', STE = '<' + '/style>';
  return '<!doctype html>\n<html lang="th">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<title>My Career Command Center</title>\n<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&family=IBM+Plex+Sans+Thai:wght@400;500;600;700&display=swap">\n'
    + ST + ' id="app-style">' + css + STE + '\n</head>\n<body>\n<div id="app"></div>\n<noscript>ต้องเปิด JavaScript เพื่อใช้งาน</noscript>\n'
    + S + ' id="app-main">' + js + SE + '\n</body>\n</html>\n';
}
async function exportStandalone() {
  let html; try { html = await standaloneHTML(); } catch (e) { toast('สร้างไฟล์ไม่ได้: โหลดไฟล์ระบบไม่สำเร็จ (' + (e && e.message || e) + ') ลองเปิดแอปขณะออนไลน์อีกครั้ง', true); return; }
  const filename = `MyCareerCommandCenter_v${APP_VERSION}.html`;
  const r = await saveFile(filename, html, 'text/html;charset=utf-8');
  if (r.ok) toast('ไฟล์ HTML ไม่มีข้อมูลของคุณติดไปด้วย เปิดไฟล์แล้ว Import JSON Backup เพื่อนำข้อมูลเข้า');
}

/* ---------- validate & import ---------- */
function validateBackup(obj) {
  const errors = [], warnings = [];
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { errors: ['ไฟล์นี้ไม่ใช่ JSON object ของระบบนี้'], warnings };
  if (obj.appId !== APP_ID && obj.app !== APP_NAME) errors.push(`ไม่ใช่ไฟล์ Backup ของ ${APP_NAME} (ไม่พบชื่อแอปในไฟล์)`);
  if (typeof obj.schemaVersion !== 'number') errors.push('ไม่พบ Data Schema Version');
  else if (obj.schemaVersion > SCHEMA_VERSION) errors.push(`ไฟล์มาจากเวอร์ชันที่ใหม่กว่า (schema ${obj.schemaVersion}) กรุณาใช้ระบบเวอร์ชันล่าสุด`);
  const d = obj.data;
  if (!d || typeof d !== 'object') errors.push('ไม่พบส่วน data ในไฟล์');
  if (errors.length) return { errors, warnings };
  ['jobs','tasks','events','careers','keywords','channels','companies'].forEach(c => {
    if (d[c] == null) { warnings.push(`ไม่มีหมวด ${COUNT_LABEL[c]} ในไฟล์ (จะใช้ค่าเริ่มต้น)`); return; }
    if (!Array.isArray(d[c])) { errors.push(`หมวด ${COUNT_LABEL[c]} ต้องเป็นรายการ (array)`); return; }
    const ids = new Set(); let noId = 0, dup = 0, bad = 0;
    d[c].forEach(r => { if (!r || typeof r !== 'object') { bad++; return; } if (!r.id) noId++; else if (ids.has(r.id)) dup++; else ids.add(r.id); });
    if (bad) errors.push(`หมวด ${COUNT_LABEL[c]} มี ${bad} รายการที่รูปแบบผิด`);
    if (noId) warnings.push(`หมวด ${COUNT_LABEL[c]} มี ${noId} รายการไม่มี ID (จะสร้าง ID ใหม่ให้)`);
    if (dup) warnings.push(`หมวด ${COUNT_LABEL[c]} มี ID ซ้ำในไฟล์ ${dup} รายการ (จะเก็บรายการแรก)`);
  });
  (d.jobs || []).forEach((j, i) => { if (j && typeof j === 'object' && (!j.company || !j.position)) warnings.push(`ตำแหน่งงานลำดับที่ ${i + 1} ไม่มีชื่อบริษัทหรือตำแหน่ง`); });
  if (obj.checksum) { const calc = hashStr(JSON.stringify(d)); if (calc !== obj.checksum) warnings.push('Checksum ไม่ตรง: ไฟล์อาจถูกแก้ไขด้วยมือหลัง Export (ยังนำเข้าได้ แต่ควรตรวจสอบข้อมูล)'); }
  else warnings.push('ไฟล์ไม่มี checksum (อาจเป็นไฟล์เก่าหรือสร้างด้วยมือ)');
  return { errors, warnings: warnings.slice(0, 30), counts: countsOf(d) };
}
function dedupeById(list) { const seen = new Set(); return list.filter(r => { if (!r.id) return true; if (seen.has(r.id)) return false; seen.add(r.id); return true; }); }
function sig(coll, r) { return coll === 'jobs' ? norm(r.company) + '|' + norm(r.position) + '|' + (r.deadline || '') : coll === 'keywords' ? norm(r.text) : coll === 'companies' || coll === 'channels' ? norm(r.name) : coll === 'careers' ? norm(r.title) : coll === 'tasks' ? norm(r.title) + '|' + (r.jobId || '') + '|' + (r.due || '') : norm(r.title) + '|' + (r.date || ''); }
async function takeSnapshot(reason) {
  const snaps = await Store.getSnapshots();
  snaps.unshift({ at: nowISO(), reason, counts: countsOf(state), data: clone(state) });
  const ok = await Store.putSnapshots(snaps.slice(0, 3));
  return ok;
}
async function doImport(obj, mode) {
  const incoming = migrate(obj.data);
  const before = countsOf(state);
  const report = { mode, added: 0, updated: 0, skipped: 0, dupes: 0 };
  if (mode === 'replace') {
    const snapOk = await takeSnapshot('ก่อน Replace All');
    const keepBackupAt = state.meta.lastBackupAt;
    const hist = state.backupHistory;
    state = incoming;
    state.backupHistory = dedupeById([...(hist || []), ...(incoming.backupHistory || [])]).slice(0, 50);
    COLLECTIONS.forEach(c => state[c] = dedupeById(state[c]));
    state.meta.lastBackupAt = incoming.meta.lastBackupAt || keepBackupAt;
    report.snapshot = snapOk ? 'สำรองข้อมูลเดิมไว้ในเบราว์เซอร์แล้ว (ย้อนกลับได้)' : 'สำรองข้อมูลเดิมไว้ในหน่วยความจำชั่วคราวเท่านั้น';
  } else {
    await takeSnapshot('ก่อน Merge');
    ['jobs','tasks','events','careers','keywords','channels','companies'].forEach(c => {
      const cur = state[c]; const byId = new Map(cur.map(r => [r.id, r])); const sigs = new Set(cur.map(r => sig(c, r)));
      dedupeById(incoming[c]).forEach(r => {
        const ex = byId.get(r.id);
        if (ex) { if ((r.updatedAt || '') > (ex.updatedAt || '')) { Object.assign(ex, r); report.updated++; } else report.skipped++; }
        else if (sigs.has(sig(c, r))) { report.dupes++; }
        else { cur.push(r); byId.set(r.id, r); sigs.add(sig(c, r)); report.added++; }
      });
    });
    // profile: keep current values, fill empty ones from file
    Object.keys(incoming.profile).forEach(k => { const v = state.profile[k]; if (v === '' || v == null || (Array.isArray(v) && !v.length)) state.profile[k] = incoming.profile[k]; });
    // renumber colliding Job IDs
    const codes = new Set(); let seq = state.meta.jobSeq || 0; state.jobs.forEach(j => { const m = /JOB-(\d+)/.exec(j.jobCode || ''); if (m) seq = Math.max(seq, +m[1]); });
    state.jobs.forEach(j => { if (codes.has(j.jobCode)) { seq++; j.jobCode = 'JOB-' + String(seq).padStart(4, '0'); } codes.add(j.jobCode); });
    state.meta.jobSeq = seq;
  }
  state.backupHistory.unshift({ id: uid('bak'), type: 'import', at: nowISO(), filename: ui.pendingImport?.name || '', records: totalRecords(), bytes: ui.pendingImport?.size || 0, version: (obj.backupVersion || '?') + ' / schema ' + obj.schemaVersion, status: mode === 'replace' ? 'Restore (Replace All) สำเร็จ' : `Merge สำเร็จ: เพิ่ม ${report.added}, อัปเดต ${report.updated}, ซ้ำ ${report.dupes}`, env: ENV_LABEL[ENV], ok: true });
  commit(null, { noRender: true });
  await new Promise(r => setTimeout(r, 400));
  await doSaveNow();
  const after = countsOf(state);
  report.before = before; report.after = after; report.expected = countsOf(incoming);
  report.verified = mode === 'replace' ? Object.keys(after).every(k => after[k] === dedupeById(incoming[k] || []).length) : true;
  report.saved = saveState.s === 'saved';
  ui.importReport = report; ui.pendingImport = null; go('backup');
  toast(mode === 'replace' ? 'Restore เสร็จแล้ว' : 'Merge เสร็จแล้ว');
}
async function doSaveNow() { clearTimeout(saveTimer); await doSave(); }
function readImportText(text, name, size) {
  let obj; try { obj = JSON.parse(text); } catch (e) { ui.pendingImport = { name, size, errors: ['อ่านไฟล์ไม่ได้: ไม่ใช่ JSON ที่ถูกต้อง (' + e.message + ')'], warnings: [] }; render(); return; }
  const v = validateBackup(obj);
  ui.pendingImport = { name, size, obj, ...v }; ui.importReport = null; render();
  setTimeout(() => { const el = $('#importPreview'); if (el) el.scrollIntoView({ block: 'start' }); }, 30);
}

VIEWS.backup = () => {
  const lb = state.meta.lastBackupAt; const since = lb ? Math.floor((Date.now() - new Date(lb)) / 86400000) : null;
  const p = ui.pendingImport, rep = ui.importReport;
  const cur = countsOf(state);
  return head('Data Backup & Restore', 'ระบบสำรองข้อมูล 3 ชั้น: 1) Browser Storage บันทึกอัตโนมัติ 2) JSON Backup ไฟล์ที่คุณเก็บเอง 3) Standalone HTML เปิดใช้นอก Claude')
  + `<div class="compare">
    <div><b>Claude Artifact</b>ข้อมูลเก็บในพื้นที่ของเบราว์เซอร์สำหรับหน้า Artifact นี้เท่านั้น ไม่ได้เก็บในบทสนทนา Claude และไม่ส่งไปให้ Claude หรือคนอื่น</div>
    <div><b>Standalone HTML</b>ไฟล์เดียวกันเปิดจาก iCloud/Google Drive/เครื่อง มีที่เก็บข้อมูลของตัวเอง <b>ไม่เห็นข้อมูลใน Artifact อัตโนมัติ</b> ต้อง Import JSON</div>
    <div><b>Browser Storage</b>${esc(storageLabel())} อยู่ในเบราว์เซอร์และเครื่องนี้เท่านั้น ถ้าล้างข้อมูลเว็บ/ใช้โหมดไม่ระบุตัวตน ข้อมูลจะหาย</div>
    <div><b>JSON Backup</b>ไฟล์ที่ดาวน์โหลดเก็บเอง ใช้ย้ายเครื่อง ย้าย Browser และกู้คืนได้ทุกเมื่อ <b>สำคัญที่สุด</b> ไม่ขึ้นกับ Claude Pro</div>
  </div>
  <div class="grid g2">
  <div class="panel" data-testid="storage-status"><div class="panel-head"><h2>Storage Status</h2></div><dl class="kv">
    <dt>ระบบที่ใช้อยู่</dt><dd>${esc(ENV_LABEL[ENV])}</dd>
    <dt>Current Storage Type</dt><dd>${esc(storageLabel())}</dd>
    <dt>Storage Availability</dt><dd>${Store.kind === 'memory' ? '<span style="color:var(--red)">Storage Unavailable</span> ' + esc(Store.error) : Store.kind === 'localstorage' ? 'ใช้ได้ (สำรอง) ' + esc(Store.error) : 'ใช้ได้'}</dd>
    <dt>สถานะการบันทึก</dt><dd>${esc({ idle: 'ยังไม่มีการเปลี่ยนแปลงในรอบนี้', saving: 'Saving…', saved: 'Saved', failed: 'Save Failed', unavailable: 'Storage Unavailable' }[saveState.s])}${saveState.msg ? ' · ' + esc(saveState.msg) : ''}</dd>
    <dt>Last Saved</dt><dd>${fmtDT(state.meta.lastSaved)}</dd>
    <dt>Last Modified</dt><dd>${fmtDT(state.meta.lastModified)}</dd>
    <dt>Last Backup</dt><dd>${lb ? fmtDT(lb) + ` (${since} วันที่แล้ว)` : '<span style="color:var(--red)">ยังไม่เคยสำรองข้อมูล</span>'}</dd>
    <dt>Backup Status</dt><dd>${!lb ? '<span class="pill red">ยังไม่เคย Backup</span>' : unsavedToBackup() ? '<span class="pill orange">มีการแก้ไขหลัง Backup ล่าสุด</span>' : '<span class="pill green">Backup เป็นปัจจุบัน</span>'}</dd>
    <dt>Total Records</dt><dd data-testid="total-records">${totalRecords()} <span class="small muted">(${Object.entries(cur).map(([k, v]) => COUNT_LABEL[k] + ' ' + v).join(' · ')})</span></dd>
    <dt>Storage Usage</dt><dd id="usage">กำลังตรวจ…</dd>
  </dl></div>
  <div class="panel"><div class="panel-head"><h2>Backup Actions</h2></div>
    <div class="dl-list">
      <button class="btn primary" data-act="backupJSON" data-testid="btn-backup">⬇ Download Full Backup (.json) — Export All Data</button>
      <div class="row"><button class="btn" data-act="exportCSV" data-what="jobs" data-testid="csv-jobs">Export Applications CSV</button><button class="btn" data-act="exportCSV" data-what="companies" data-testid="csv-companies">Export Companies CSV</button><button class="btn" data-act="exportCSV" data-what="keywords" data-testid="csv-keywords">Export Keywords CSV</button><button class="btn" data-act="exportCSV" data-what="tasks" data-testid="csv-tasks">Export Tasks CSV</button></div>
      <button class="btn" data-act="exportStandalone" data-testid="btn-standalone">⬇ Download Standalone HTML (ไฟล์ระบบสำหรับเปิดนอก Claude)</button>
      ${'storage' in navigator && navigator.storage.persist ? `<button class="btn" data-act="persist">ขอให้เบราว์เซอร์เก็บข้อมูลถาวร (Persistent Storage)</button>` : ''}
    </div>
    <p class="small muted">ชื่อไฟล์อัตโนมัติ: MyCareer_Backup_${stamp()}.json · CSV ใช้ UTF-8 (เปิดภาษาไทยใน Excel ได้) ${ENV === 'artifact' ? '<br><b>ใน Claude Artifact:</b> ระบบจะขอให้คุณยืนยันการบันทึกไฟล์ ถ้าบันทึกไม่ได้ จะแสดงข้อมูลให้คัดลอกแทน และจะไม่บันทึกว่า Backup สำเร็จ' : ''}</p>
    <label class="f" for="remDays" style="max-width:260px"><span>เตือนให้ Backup ทุก (วัน)</span><input type="number" id="remDays" min="1" max="90" value="${esc(state.settings.backupReminderDays)}" data-chg="setting" data-k="backupReminderDays"></label>
    <label class="f" for="themeSel" style="max-width:260px;margin-top:8px"><span>ธีมการแสดงผล</span><select id="themeSel" data-chg="settingTheme">${[['system','ตามระบบ'],['light','สว่าง'],['dark','มืด']].map(([k, l]) => `<option value="${k}" ${state.settings.theme === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="row small" style="margin-top:8px"><input type="checkbox" data-chg="settingBool" data-k="warnOnExit" ${state.settings.warnOnExit ? 'checked' : ''}> เตือนก่อนปิดหน้าเมื่อมีข้อมูลที่ยังไม่ได้ Backup (เบราว์เซอร์บางตัว/บางหน้าอาจไม่แสดง)</label>
  </div></div>
  <div class="panel" id="importPanel"><div class="panel-head"><h2>Restore Actions — Import JSON Backup</h2></div>
    <div class="row"><label class="btn primary" for="importFile" style="cursor:pointer">เลือกไฟล์ JSON…</label><input type="file" id="importFile" accept=".json,application/json" hidden data-chg="importFile" data-testid="import-file"><button class="btn" data-act="pasteImport">วางข้อความ JSON</button><span class="small muted">ขั้นตอน: เลือกไฟล์ → ตรวจสอบ (Validate Backup) → ดูจำนวนรายการ → เลือก Replace All หรือ Merge → ยืนยัน</span></div>
    ${p ? `<div id="importPreview" class="panel" style="margin-top:12px;background:var(--surface-2)"><h3>ผลการตรวจสอบไฟล์: ${esc(p.name)} <span class="faint small">${fmtBytes(p.size)}</span></h3>
      ${p.errors.length ? `<div class="banner red" style="margin-top:8px" data-testid="import-errors"><div><b>นำเข้าไม่ได้</b><br>${p.errors.map(esc).join('<br>')}</div></div>` : `<div class="banner info" style="margin-top:8px" data-testid="import-valid"><div class="grow"><b>ไฟล์ถูกต้อง</b> · Backup ${esc(p.obj.backupVersion || '?')} · schema ${esc(p.obj.schemaVersion)} · Export เมื่อ ${fmtDT(p.obj.exportDate)} จาก ${esc(p.obj.exportedFrom || '?')}</div></div>
      <div class="table-wrap" style="margin-top:8px"><table><thead><tr><th>หมวด</th><th>ในไฟล์</th><th>ในระบบตอนนี้</th></tr></thead><tbody>${Object.keys(COUNT_LABEL).map(k => `<tr><td>${COUNT_LABEL[k]}</td><td class="num">${p.counts[k]}</td><td class="num">${cur[k]}</td></tr>`).join('')}</tbody></table></div>
      ${p.warnings.length ? `<div class="note" style="margin-top:8px"><b>คำเตือน</b><br>${p.warnings.map(esc).join('<br>')}</div>` : ''}
      <div class="row" style="margin-top:10px"><button class="btn danger" data-act="importGo" data-mode="replace" data-testid="btn-replace">Replace All: แทนที่ข้อมูลเดิมทั้งหมด</button><button class="btn primary" data-act="importGo" data-mode="merge" data-testid="btn-merge">Merge: รวมกับข้อมูลเดิม (ตรวจ ID กันซ้ำ)</button><button class="btn ghost" data-act="importCancel">ยกเลิก</button></div>`}
    </div>` : ''}
    ${rep ? `<div class="banner ${rep.verified && rep.saved ? 'info' : 'red'}" style="margin-top:12px" data-testid="import-report"><div class="grow"><b>${rep.mode === 'replace' ? 'Restore (Replace All)' : 'Merge'} เสร็จแล้ว</b> · ${rep.mode === 'merge' ? `เพิ่ม ${rep.added} · อัปเดต ${rep.updated} · ข้ามเพราะเหมือนเดิม/เก่ากว่า ${rep.skipped} · ข้ามเพราะซ้ำ ${rep.dupes}` : esc(rep.snapshot || '')}<br>ตรวจจำนวนหลัง Restore: ${Object.keys(COUNT_LABEL).map(k => `${COUNT_LABEL[k]} ${rep.before[k]}→<b>${rep.after[k]}</b>`).join(' · ')}<br>${rep.verified ? 'จำนวนรายการตรงกับไฟล์' : '<b>จำนวนรายการไม่ตรงกับไฟล์ กรุณาตรวจสอบ</b>'} · ${rep.saved ? 'บันทึกลงเบราว์เซอร์แล้ว (Saved)' : '<b>ยังบันทึกลงเบราว์เซอร์ไม่สำเร็จ</b>'}</div><button class="btn sm" data-act="undoRestore">ย้อนกลับไปข้อมูลก่อน Restore</button></div>` : ''}
  </div>
  <div class="panel"><div class="panel-head"><h2>Backup History</h2><span class="small muted">บันทึกเฉพาะการ Export/Import ที่เกิดขึ้นจริงในเบราว์เซอร์นี้</span></div>
    ${state.backupHistory.length ? `<div class="table-wrap"><table data-testid="backup-history"><thead><tr><th>วันที่</th><th>ประเภท</th><th>ชื่อไฟล์</th><th>จำนวนรายการ</th><th>ขนาดไฟล์</th><th>เวอร์ชัน</th><th>สถานะ</th></tr></thead><tbody>${state.backupHistory.slice(0, 30).map(h => `<tr><td class="small">${fmtDT(h.at)}</td><td class="small">${esc({ export: 'JSON Backup', csv: 'CSV', import: 'Import' }[h.type] || h.type)}</td><td class="small mono">${esc(h.filename)}</td><td class="num">${h.records}</td><td class="small">${fmtBytes(h.bytes)}</td><td class="small">${esc(h.version)}</td><td class="small"><span class="pill ${h.ok ? 'green' : 'orange'}">${esc(h.status)}</span></td></tr>`).join('')}</tbody></table></div>` : '<div class="muted small">ยังไม่มีประวัติ</div>'}
  </div>
  <div class="panel"><div class="panel-head"><h2>เครื่องมือข้อมูล</h2></div><div class="row">
    <button class="btn" data-act="loadSamples">เพิ่มข้อมูลตัวอย่าง (สำหรับทดลอง)</button><button class="btn" data-act="removeSamples">ลบข้อมูลตัวอย่างทั้งหมด</button><button class="btn" data-act="restoreSeeds">เติมข้อมูลอ้างอิงที่ถูกลบกลับมา</button><button class="btn danger" data-act="wipeAll">ล้างข้อมูลทั้งหมดในเบราว์เซอร์นี้</button></div>
    <p class="small muted">ข้อมูลส่วนตัวและเอกสารสมัครงานไม่ถูกส่งไปยัง Server ภายนอก ระบบไม่มีการเชื่อมต่อเครือข่ายสำหรับข้อมูล (ยกเว้นโหลดฟอนต์ ซึ่งไม่จำเป็นต่อการทำงาน และลิงก์ที่คุณกดเปิดเอง)</p></div>`;
};
AFTER.backup = async () => {
  const el = $('#usage'); if (!el) return;
  const own = new Blob([JSON.stringify(state)]).size;
  let txt = `ข้อมูลของระบบ ${fmtBytes(own)}`;
  try { if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); txt += ` · เบราว์เซอร์รายงานใช้ ${fmtBytes(e.usage)} จากโควตา ${fmtBytes(e.quota)}`; } else txt += ' · เบราว์เซอร์นี้ไม่รายงานโควตา'; } catch (e) { txt += ' · ตรวจโควตาไม่ได้'; }
  try { if (navigator.storage && navigator.storage.persisted) txt += (await navigator.storage.persisted()) ? ' · Persistent: ใช่' : ' · Persistent: ไม่ (เบราว์เซอร์อาจลบได้เมื่อพื้นที่เต็ม)'; } catch (e) {}
  if ($('#usage')) $('#usage').textContent = txt;
};
CHANGES.importFile = el => { const f = el.files && el.files[0]; if (!f) return; if (f.size > 50 * 1048576) { toast('ไฟล์ใหญ่เกิน 50MB', true); return; } const rd = new FileReader(); rd.onload = () => readImportText(String(rd.result), f.name, f.size); rd.onerror = () => toast('อ่านไฟล์ไม่ได้', true); rd.readAsText(f); el.value = ''; };
CHANGES.setting = el => { const v = Math.max(1, Math.min(90, parseInt(el.value, 10) || 7)); state.settings[el.dataset.k] = v; commit('บันทึกการตั้งค่าแล้ว'); };
CHANGES.settingTheme = el => { state.settings.theme = el.value; commit('เปลี่ยนธีมแล้ว'); };
CHANGES.settingBool = el => { state.settings[el.dataset.k] = el.checked; commit('บันทึกการตั้งค่าแล้ว', { noRender: true }); };
Object.assign(ACTIONS, {
  backupJSON: () => exportFullBackup(),
  exportCSV: el => exportCSV(el.dataset.what),
  exportStandalone: () => exportStandalone(),
  persist: async () => { try { const ok = await navigator.storage.persist(); toast(ok ? 'เบราว์เซอร์อนุญาตให้เก็บข้อมูลถาวรแล้ว' : 'เบราว์เซอร์ไม่อนุญาต (ยังใช้งานได้ตามปกติ แต่ควร Backup สม่ำเสมอ)', !ok); render(); } catch (e) { toast('ขอสิทธิ์ไม่ได้', true); } },
  pasteImport: () => openModal({ title: 'วางข้อความ JSON Backup', body: '<textarea id="pasteBox" class="mono small" style="min-height:240px" placeholder="วางเนื้อหาไฟล์ .json ที่นี่"></textarea>', foot: '<button class="btn primary" data-pgo>ตรวจสอบไฟล์</button>', onMount: (el, close) => { el.querySelector('[data-pgo]').onclick = () => { const t = el.querySelector('#pasteBox').value; close(true); readImportText(t, 'ข้อความที่วาง', new Blob([t]).size); }; } }),
  importCancel: () => { ui.pendingImport = null; render(); },
  importGo: async el => {
    const p = ui.pendingImport; if (!p || p.errors.length) return; const mode = el.dataset.mode;
    const msg = mode === 'replace' ? `<b>Replace All จะแทนที่ข้อมูลปัจจุบันทั้งหมด</b> (ตำแหน่งงาน ${state.jobs.length}, งาน ${state.tasks.length}, รวม ${totalRecords()} รายการ) ด้วยข้อมูลในไฟล์ (${Object.values(p.counts).reduce((a, b) => a + b, 0)} รายการ)<br><br>ระบบจะเก็บสำเนาข้อมูลเดิมไว้ในเบราว์เซอร์ก่อน เพื่อย้อนกลับได้ แนะนำให้ Download Full Backup ของข้อมูลปัจจุบันก่อนด้วย` : `Merge จะเพิ่มรายการใหม่จากไฟล์ และอัปเดตรายการที่มี ID เดียวกันเมื่อไฟล์ใหม่กว่า รายการที่ซ้ำจะถูกข้าม ข้อมูลเดิมจะไม่ถูกลบ`;
    if (!(await confirmBox(msg, { ok: mode === 'replace' ? 'ยืนยัน Replace All' : 'ยืนยัน Merge', danger: mode === 'replace' }))) return;
    await doImport(p.obj, mode);
  },
  undoRestore: async () => {
    const snaps = await Store.getSnapshots(); if (!snaps.length) { toast('ไม่พบข้อมูลก่อน Restore', true); return; }
    const s = snaps[0];
    if (!(await confirmBox(`ย้อนกลับไปข้อมูลเมื่อ ${fmtDT(s.at)} (${s.reason})? ข้อมูลปัจจุบันจะถูกแทนที่`, { ok: 'ย้อนกลับ', danger: true }))) return;
    state = migrate(s.data); await Store.putSnapshots(snaps.slice(1)); ui.importReport = null; commit('ย้อนกลับแล้ว');
  },
  restoreSeeds: () => {
    const seeds = seedCollections(); let n = 0;
    ['careers','keywords','channels','companies'].forEach(c => { const ids = new Set(state[c].map(r => r.id)); seeds[c].forEach(r => { if (!ids.has(r.id)) { state[c].push(r); n++; } }); });
    commit(n ? `เติมข้อมูลอ้างอิงกลับมา ${n} รายการ` : 'ข้อมูลอ้างอิงครบอยู่แล้ว');
  },
  wipeAll: async () => {
    if (!(await confirmBox(`<b>ล้างข้อมูลทั้งหมดในเบราว์เซอร์นี้</b> (${totalRecords()} รายการ) แล้วเริ่มใหม่? ระบบจะเก็บสำเนาไว้ 1 ชุดเพื่อย้อนกลับได้ แต่ควร Download Full Backup ก่อน`, { ok: 'ล้างข้อมูลทั้งหมด', danger: true }))) return;
    await takeSnapshot('ก่อนล้างข้อมูลทั้งหมด');
    const hist = state.backupHistory; state = freshState(); state.backupHistory = hist; commit('ล้างข้อมูลแล้ว (ย้อนกลับได้จากปุ่มในหน้านี้หลัง Restore)');
  }
});

/* ===== INIT ===== */
let onAfterSave = null;
async function boot() {
  const root = document.getElementById('app');
  root.innerHTML = shellHTML();
  $('#envTag').textContent = ENV_LABEL[ENV]; $('#envSide').textContent = ENV_LABEL[ENV];
  setSave('saving', 'กำลังเปิดที่เก็บข้อมูล');
  await Store.init();
  let loaded = null, loadErr = '';
  try { loaded = await Store.load(); } catch (e) { loadErr = String(e && e.message || e); }
  if (loadErr) {
    // stored data unreadable: do NOT overwrite it. Run in memory and tell the user.
    state = freshState(); Store.error = 'อ่านข้อมูลเดิมไม่ได้: ' + loadErr; Store.kind = 'memory';
    setSave('unavailable', Store.error);
  } else {
    state = loaded ? migrate(loaded) : freshState();
    if (!loaded) { if (Store.kind !== 'memory') { await doSaveNow(); } else setSave('unavailable', Store.error); }
    else setSave(Store.kind === 'memory' ? 'unavailable' : 'idle');
    // one-time posting packs (real postings from the user's screenshots): add to wishlist, never overwrite
    let packRes = null;
    try { packRes = typeof applyPostingPacks === 'function' ? applyPostingPacks(state) : null; } catch (e) { console.error(e); }
    if (packRes) {
      state.meta.lastModified = nowISO();
      if (Store.kind !== 'memory') await doSaveNow();
      ui.packNotice = packRes;
    }
  }
  const gs = $('#globalSearch');
  gs.addEventListener('input', debounce(() => { ui.q = gs.value; if (ui.q.trim()) { if (ui.view !== 'search') { ui.prevView = ui.view; } ui.view = 'search'; render(); } else if (ui.view === 'search') { go(ui.prevView || 'dashboard'); } }, 220));
  const hv = (location.hash || '').slice(1);
  ui.view = VIEWS[hv] && hv !== 'search' ? hv : (Prefs.get('view', 'dashboard'));
  if (!VIEWS[ui.view] || ui.view === 'search') ui.view = 'dashboard';
  render();
  if (ui.packNotice) { const r = ui.packNotice; toast(`เพิ่มงานจากภาพหน้าจอเข้า "งานที่สนใจ" ${r.added.length} ตำแหน่ง${r.merged.length ? ` · เติมคุณสมบัติให้งานเดิม ${r.merged.length}` : ''}${r.skipped.length ? ` · ข้ามงานที่มีอยู่แล้ว ${r.skipped.length}` : ''}${Store.kind === 'memory' ? ' (ยังไม่ได้บันทึกถาวร)' : ''}`); }
  window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (VIEWS[h] && h !== ui.view) go(h); });
  window.addEventListener('beforeunload', e => {
    if (saving || saveState.s === 'saving' || (state.settings.warnOnExit && unsavedToBackup())) { e.preventDefault(); e.returnValue = ''; return ''; }
  });
  window.MCCC = { get state() { return state; }, Store, get saveState() { return saveState; }, buildBackup, validateBackup, standaloneHTML, daysUntil, deadlineInfo, metrics, ENV };
}
document.addEventListener('DOMContentLoaded', boot);
if (document.readyState !== 'loading') { document.removeEventListener('DOMContentLoaded', boot); boot(); }
