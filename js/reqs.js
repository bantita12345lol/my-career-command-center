/* ========== Requirement check: each posting requirement vs. "My Career Profile" ==========
   Computed live (edit the profile → every job updates). The user can override any line (✓ / ✗ / auto).
   States: ok = ตรง · no = ไม่ตรง (red background) · check = ข้อมูลไม่พอ ต้องตรวจเอง */
const REQ_TYPES = { degree: 'วุฒิ/สาขา', gpa: 'GPA', exp: 'ประสบการณ์', skill: 'ทักษะ', english: 'ภาษาอังกฤษ', toeic: 'TOEIC', age: 'อายุ', gender: 'เพศ', soft: 'Soft skill', other: 'เงื่อนไขอื่น' };
const REQ_KINDS = { must: 'ต้องมี', plus: 'ข้อได้เปรียบ' };
const lcs = s => String(s == null ? '' : s).toLowerCase();
function reqProfileText(p) { return lcs([...(p.skills || []), p.experience || ''].join(' | ')); }
function reqEval(r, p = state.profile) {
  if (r.override === 'ok') return { s: 'ok', why: 'ยืนยันเองว่าตรง' };
  if (r.override === 'no') return { s: 'no', why: 'ยืนยันเองว่าไม่ตรง' };
  const kw = (r.kw || []).map(lcs).filter(Boolean);
  const yrs = Number.isFinite(parseFloat(p.experienceYears)) ? parseFloat(p.experienceYears) : 0;
  switch (r.type) {
    case 'degree': {
      const t = lcs((p.degree || '') + ' ' + (p.major || ''));
      if (!t.trim()) return { s: 'check', why: 'ยังไม่ได้กรอกวุฒิ/สาขาในโปรไฟล์' };
      const hit = kw.find(k => t.includes(k));
      return hit ? { s: 'ok', why: 'โปรไฟล์: ' + [p.degree, p.major].filter(Boolean).join(', ') } : { s: 'no', why: 'สาขาในโปรไฟล์ไม่อยู่ในรายการ: ' + (p.major || '') };
    }
    case 'gpa': {
      const g = parseFloat(p.gpa);
      if (!Number.isFinite(g)) return { s: 'check', why: 'ยังไม่ได้กรอก GPA ในโปรไฟล์' };
      return g >= r.min ? { s: 'ok', why: `GPA ${p.gpa} ผ่านขั้นต่ำ ${r.min}` } : { s: 'no', why: `GPA ${p.gpa} ต่ำกว่า ${r.min}` };
    }
    case 'exp': {
      if (r.newGradOk) return { s: 'ok', why: 'ประกาศรับเด็กจบใหม่' + (yrs ? '' : ' (โปรไฟล์: ยังไม่มีประสบการณ์ทำงานเต็มเวลา)') };
      const need = r.min != null ? r.min : (r.domain ? 0.01 : 0);
      if (yrs >= need) return r.domain ? { s: 'check', why: `มีประสบการณ์ ${yrs} ปี · ตรวจเองว่าตรงสาย: ${r.domain}` } : { s: 'ok', why: `ประสบการณ์ ${yrs} ปี` };
      return { s: 'no', why: `ต้องการ${r.min ? ' ' + r.min + '+ ปี' : 'ประสบการณ์ทำงาน'}${r.domain ? ' ด้าน ' + r.domain : ''} · โปรไฟล์: ${yrs} ปี (ไม่นับฝึกงาน/สหกิจ)` };
    }
    case 'skill': {
      const t = reqProfileText(p); const hit = kw.find(k => t.includes(k));
      return hit ? { s: 'ok', why: 'มีในทักษะโปรไฟล์ (' + hit + ')' } : { s: 'no', why: 'ยังไม่มีในทักษะของโปรไฟล์' };
    }
    case 'soft': {
      const t = reqProfileText(p); const hit = kw.find(k => t.includes(k));
      return hit ? { s: 'ok', why: 'มีในทักษะโปรไฟล์ (' + hit + ')' } : { s: 'check', why: 'ประเมินจากโปรไฟล์ไม่ได้ ตรวจเอง' };
    }
    case 'toeic': {
      const sc = parseFloat(p.toeicScore);
      if (!Number.isFinite(sc)) return { s: 'check', why: 'ยังไม่มีคะแนน TOEIC ในโปรไฟล์' };
      return sc >= r.min ? { s: 'ok', why: `TOEIC ${sc} ≥ ${r.min}` } : { s: 'no', why: `TOEIC ${sc} ต่ำกว่า ${r.min}` };
    }
    case 'english': {
      const sc = parseFloat(p.toeicScore); const e = lcs(p.english);
      if (Number.isFinite(sc) && r.level !== 'communicate') return sc >= (r.level === 'business' ? 700 : 600) ? { s: 'ok', why: `TOEIC ${sc}` } : { s: 'no', why: `TOEIC ${sc} อาจยังไม่ถึงระดับที่ประกาศต้องการ` };
      if (!e) return { s: 'check', why: 'ยังไม่ได้กรอกระดับภาษาอังกฤษในโปรไฟล์' };
      if (/พื้นฐาน|basic|beginner|เริ่มต้น/.test(e)) return r.level === 'communicate' ? { s: 'check', why: 'โปรไฟล์: ' + p.english } : { s: 'no', why: 'โปรไฟล์: ' + p.english };
      return { s: 'check', why: 'โปรไฟล์: ' + p.english + ' · ตรวจเอง' };
    }
    case 'age': {
      const a = parseFloat(p.age);
      if (!Number.isFinite(a)) return { s: 'check', why: 'ยังไม่ได้กรอกอายุในโปรไฟล์' };
      return a >= r.min && a <= r.max ? { s: 'ok', why: `อายุ ${a} ปี` } : { s: 'no', why: `อายุ ${a} ปี อยู่นอกช่วง ${r.min}–${r.max}` };
    }
    case 'gender': {
      if (!p.gender) return { s: 'check', why: 'ยังไม่ได้กรอกเพศในโปรไฟล์' };
      return lcs(p.gender).includes(lcs(r.value)) ? { s: 'ok', why: 'โปรไฟล์: ' + p.gender } : { s: 'no', why: 'ประกาศระบุ' + r.value + ' · โปรไฟล์: ' + p.gender };
    }
    default: return { s: 'check', why: 'ตรวจเอง' };
  }
}
function reqSummary(j) {
  const list = (j.reqs || []).map(r => ({ r, e: reqEval(r) }));
  const c = s => list.filter(x => x.e.s === s);
  return { list, ok: c('ok').length, check: c('check').length, noMust: c('no').filter(x => x.r.kind !== 'plus').length, noPlus: c('no').filter(x => x.r.kind === 'plus').length };
}
function reqBadge(j) {
  if (!j.reqs || !j.reqs.length) return '';
  const s = reqSummary(j); const no = s.noMust + s.noPlus;
  const color = s.noMust ? 'red' : s.noPlus ? 'orange' : 'green';
  return `<span class="pill ${color}" data-testid="req-badge" title="ต้องมีแต่ยังไม่ตรง ${s.noMust} · ข้อได้เปรียบที่ยังไม่มี ${s.noPlus} · ตรวจเอง ${s.check}">คุณสมบัติ ✓${s.ok} ✗${no}${s.check ? ' ?' + s.check : ''}</span>`;
}
function reqItemHTML(r, e, editable) {
  const ov = r.override === 'ok' ? '✓ ยืนยันว่าตรง' : r.override === 'no' ? '✗ ยืนยันว่าไม่ตรง' : 'อัตโนมัติ';
  return `<li class="req req-${e.s}${r.kind === 'plus' ? ' req-plus' : ''}" data-req="${esc(r.id)}" data-s="${e.s}"><span class="req-ico" aria-hidden="true">${e.s === 'ok' ? '✓' : e.s === 'no' ? '✗' : '?'}</span>
    <span class="req-txt">${esc(r.text)}${r.kind === 'plus' ? '<span class="req-tag">ข้อได้เปรียบ</span>' : ''}<span class="req-why">${esc(REQ_TYPES[r.type] || '')} · ${esc(e.why)}</span></span>
    ${editable ? `<span class="req-acts"><button type="button" class="btn sm" data-reqcycle="${esc(r.id)}" title="สลับ: อัตโนมัติ → ยืนยันว่าตรง → ยืนยันว่าไม่ตรง">${ov}</button><button type="button" class="icon-btn" data-reqdel="${esc(r.id)}" aria-label="ลบข้อนี้">✕</button></span>` : ''}</li>`;
}
function reqListHTML(j, { editable = false, onlyNo = false, limit = 0 } = {}) {
  let list = reqSummary(j).list;
  if (onlyNo) list = list.filter(x => x.e.s === 'no');
  const more = limit && list.length > limit ? list.length - limit : 0;
  if (limit) list = list.slice(0, limit);
  return `<ul class="req-list">${list.map(x => reqItemHTML(x.r, x.e, editable)).join('')}</ul>${more ? `<div class="small muted">และอีก ${more} ข้อ</div>` : ''}`;
}
function reqPanelHTML(j) {
  const has = j.reqs && j.reqs.length;
  return `<div class="req-panel" id="reqPanel"><div class="panel-head"><h3>คุณสมบัติตามประกาศ เทียบกับโปรไฟล์ของฉัน</h3><span id="reqSum">${reqBadge(j)}</span></div>
    <p class="small muted">ระบบเทียบกับหน้า <b>My Career Profile</b> อัตโนมัติ (ทักษะ, สาขา, GPA, ประสบการณ์, TOEIC, อายุ) · <b>พื้นสีแดง = ยังไม่ตรง</b> · เขียว = ตรง · เทา = ข้อมูลไม่พอ ตรวจเอง · กดปุ่มด้านขวาเพื่อยืนยันเองได้ · เพิ่มทักษะในโปรไฟล์แล้วผลจะเปลี่ยนตาม</p>
    <div id="reqList">${has ? reqListHTML(j, { editable: true }) : '<p class="small muted">ยังไม่มีรายการคุณสมบัติ เพิ่มจากประกาศได้ด้านล่าง</p>'}</div>
    <div class="req-add"><input type="text" id="reqNewText" placeholder="เพิ่มคุณสมบัติจากประกาศ เช่น AutoCAD, SolidWorks" aria-label="คุณสมบัติใหม่">
      <select id="reqNewType" aria-label="ประเภท">${['skill', 'soft', 'degree', 'exp', 'english', 'other'].map(t => `<option value="${t}">${REQ_TYPES[t]}</option>`).join('')}</select>
      <select id="reqNewKind" aria-label="ระดับ"><option value="must">ต้องมี</option><option value="plus">ข้อได้เปรียบ</option></select>
      <button type="button" class="btn sm" data-reqadd>+ เพิ่ม</button></div></div>`;
}
function bindReqPanel(el, j, onDirty) {
  const panel = $('#reqPanel', el); if (!panel) return;
  const repaint = () => { $('#reqList', el).innerHTML = j.reqs && j.reqs.length ? reqListHTML(j, { editable: true }) : '<p class="small muted">ยังไม่มีรายการคุณสมบัติ</p>'; $('#reqSum', el).innerHTML = reqBadge(j); };
  panel.addEventListener('click', e => {
    const cy = e.target.closest('[data-reqcycle]'), dl = e.target.closest('[data-reqdel]'), ad = e.target.closest('[data-reqadd]');
    if (cy) { const r = j.reqs.find(x => x.id === cy.dataset.reqcycle); r.override = !r.override ? 'ok' : r.override === 'ok' ? 'no' : undefined; if (!r.override) delete r.override; onDirty(); repaint(); }
    else if (dl) { j.reqs = j.reqs.filter(x => x.id !== dl.dataset.reqdel); onDirty(); repaint(); }
    else if (ad) {
      const text = $('#reqNewText', el).value.trim(); if (!text) { toast('กรุณาพิมพ์คุณสมบัติ', true); return; }
      const type = $('#reqNewType', el).value, kind = $('#reqNewKind', el).value;
      const kw = ['skill', 'soft', 'degree'].includes(type) ? text.split(/[,/]| และ | or | and /).map(s => s.trim()).filter(s => s.length > 1) : [];
      j.reqs = [...(j.reqs || []), { id: uid('rq'), text, type, kind, kw }]; $('#reqNewText', el).value = ''; onDirty(); repaint();
    }
  });
}
/* text summary for the plain "qual" fields (used when a posting pack is added) */
function reqFieldsFrom(reqs) {
  const pick = (...types) => reqs.filter(r => types.includes(r.type)).map(r => (r.kind === 'plus' ? '(ข้อได้เปรียบ) ' : '') + r.text).join('\n');
  const f = {};
  const deg = reqs.find(r => r.type === 'degree'); if (deg) f.reqDegree = deg.text;
  const g = reqs.find(r => r.type === 'gpa'); if (g) f.reqGpa = String(g.min);
  const a = reqs.find(r => r.type === 'age'); if (a) f.reqAge = `${a.min}–${a.max} ปี`;
  f.reqExperience = pick('exp'); f.reqEnglish = pick('english');
  const t = reqs.find(r => r.type === 'toeic'); if (t) f.reqToeic = String(t.min);
  f.reqTechnical = pick('skill'); f.reqSoft = pick('soft'); f.reqSpecial = pick('other', 'gender');
  Object.keys(f).forEach(k => { if (!f[k]) delete f[k]; });
  return f;
}
