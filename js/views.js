/* ===== VIEWS ===== */
const VIEWS = {}, AFTER = {};
const head = (title, sub, actions = '') => `<div class="page-head"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="row">${actions}</div></div>`;
const emptyBox = (t, s, act = '') => `<div class="empty"><b>${t}</b>${s}${act ? `<div style="margin-top:10px">${act}</div>` : ''}</div>`;

/* ---------- metrics (all computed from stored records) ---------- */
function metrics() {
  const J = state.jobs;
  const active = j => !CLOSED_STATUSES.includes(j.status);
  const near = J.filter(j => { const d = daysUntil(j.deadline); return d !== null && d >= 0 && d <= (Number(state.settings.deadlineSoonDays) || 7) && active(j); });
  const expired = J.filter(j => { const d = daysUntil(j.deadline); return d !== null && d < 0; });
  return {
    total: J.length,
    applied: J.filter(isApplied).length,
    waiting: J.filter(j => ['applied','waiting'].includes(j.status)).length,
    exam: J.filter(j => ['assessment','written_exam'].includes(j.status)).length,
    interview: J.filter(j => ['hr_interview','tech_interview','final_interview'].includes(j.status)).length,
    offer: J.filter(reachedOffer).length,
    rejected: J.filter(j => j.status === 'rejected').length,
    near: near.length, expired: expired.length
  };
}
function stageFilter(stage) {
  const soon = Number(state.settings.deadlineSoonDays) || 7;
  return ({
    applied: isApplied, waiting: j => ['applied','waiting'].includes(j.status), exam: j => ['assessment','written_exam'].includes(j.status),
    interview: j => ['hr_interview','tech_interview','final_interview'].includes(j.status), offer: reachedOffer, rejected: j => j.status === 'rejected',
    near: j => { const d = daysUntil(j.deadline); return d !== null && d >= 0 && d <= soon && !CLOSED_STATUSES.includes(j.status); },
    expired: j => { const d = daysUntil(j.deadline); return d !== null && d < 0; }
  })[stage] || (() => true);
}
const STAGE_LABEL = { applied: 'สมัครแล้ว', waiting: 'กำลังรอติดต่อ', exam: 'กำลังสอบ', interview: 'กำลังสัมภาษณ์', offer: 'ได้รับ Offer', rejected: 'ไม่ผ่าน', near: 'ใกล้หมดเขต', expired: 'หมดเขตแล้ว' };

function barList(rows, colorVar = '--accent', suffix = '') {
  if (!rows.length) return '<div class="muted small">ยังไม่มีข้อมูล</div>';
  const max = Math.max(...rows.map(r => r[1]), 1);
  return `<div class="bars">${rows.map(([l, v, extra]) => `<div class="bar-row"><span class="lbl" title="${esc(l)}">${esc(l)}</span><div class="bar-track"><div class="bar-fill" style="width:${(v / max * 100).toFixed(1)}%;background:var(${colorVar})"></div></div><span class="val">${v}${suffix}${extra ? ` <span class="faint">${extra}</span>` : ''}</span></div>`).join('')}</div>`;
}
function countBy(list, fn, top = 6) { const m = new Map(); list.forEach(x => { const k = fn(x); if (!k) return; m.set(k, (m.get(k) || 0) + 1); }); return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, top); }
function monthlyChart() {
  const now = new Date(); const months = [];
  for (let i = 11; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); months.push([d.getFullYear() + '-' + pad(d.getMonth() + 1), TH_M[d.getMonth()] + ' ' + String(d.getFullYear()).slice(2)]); }
  const ap = months.map(([k]) => state.jobs.filter(j => (j.dateApplied || '').startsWith(k)).length);
  const of = months.map(([k]) => state.jobs.filter(j => (j.dateOffer || '').startsWith(k)).length);
  const max = Math.max(1, ...ap, ...of); const W = 640, H = 190, L = 28, B = 26, T = 10; const cw = (W - L - 6) / 12; const sc = v => (H - B - T) * v / max;
  const ticks = [...new Set([0, Math.ceil(max / 2), max])];
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="จำนวนสมัครและ Offer รายเดือน">
    ${ticks.map(t => `<line x1="${L}" x2="${W - 4}" y1="${H - B - sc(t)}" y2="${H - B - sc(t)}" stroke="var(--line)" stroke-width="1"/><text x="${L - 6}" y="${H - B - sc(t) + 3}" text-anchor="end">${t}</text>`).join('')}
    ${months.map(([, lab], i) => { const x = L + i * cw + 4; const bw = (cw - 10) / 2; return `<rect x="${x}" y="${H - B - sc(ap[i])}" width="${bw}" height="${sc(ap[i])}" fill="var(--accent)" rx="2"><title>${lab}: สมัคร ${ap[i]}</title></rect><rect x="${x + bw + 2}" y="${H - B - sc(of[i])}" width="${bw}" height="${sc(of[i])}" fill="var(--green)" rx="2"><title>${lab}: Offer ${of[i]}</title></rect><text x="${x + bw}" y="${H - 8}" text-anchor="middle">${lab}</text>`; }).join('')}
  </svg></div><div class="legend"><span><i style="background:var(--accent)"></i>สมัคร (ตามวันที่สมัคร)</span><span><i style="background:var(--green)"></i>Offer (ตามวันที่ได้รับ Offer)</span></div>`;
}
function rate(n, d) { return d ? Math.round(n / d * 100) + '%' : '—'; }

VIEWS.dashboard = () => {
  const m = metrics(); const J = state.jobs;
  const cards = [['total','จำนวนงานที่สนใจทั้งหมด',m.total,'--line-strong',''],['applied','สมัครแล้ว',m.applied,'--teal','applied'],['waiting','กำลังรอติดต่อ',m.waiting,'--teal','waiting'],['exam','กำลังสอบ',m.exam,'--violet','exam'],['interview','กำลังสัมภาษณ์',m.interview,'--orange','interview'],['offer','ได้รับ Offer',m.offer,'--green','offer'],['rejected','ไม่ผ่าน',m.rejected,'--red','rejected'],['near',`ใกล้หมดเขต (≤${state.settings.deadlineSoonDays || 7} วัน)`,m.near,'--orange','near'],['expired','หมดเขตแล้ว',m.expired,'--grey','expired']];
  const upcomingDl = J.map(j => ({ j, i: deadlineInfo(j) })).filter(x => x.i.d !== null && x.i.d >= 0 && !CLOSED_STATUSES.includes(x.j.status)).sort((a, b) => a.i.d - b.i.d).slice(0, 6);
  const evs = allEvents().filter(e => { const d = daysUntil(e.date); return d !== null && d >= 0 && d <= 14; }).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8);
  const ap = J.filter(isApplied), iv = J.filter(reachedInterview), of = J.filter(reachedOffer);
  const byCat = CAREER_CATS.map(c => { const list = ap.filter(j => j.careerCategory === c.id); return [c.th, list.length, list.filter(reachedInterview).length, list.filter(reachedOffer).length]; }).filter(r => r[1] > 0);
  const byOrg = countBy(ap, j => j.orgType, 9).map(([k, n]) => { const list = ap.filter(j => j.orgType === k); return [k, n, list.filter(reachedInterview).length, list.filter(reachedOffer).length]; });
  return head('Dashboard', `สรุปจากข้อมูลจริงในระบบ ณ ${fmtD(todayISO())} · ทั้งหมด ${J.length} ตำแหน่ง`, J.length ? '' : `<button class="btn" data-act="loadSamples">ลองใช้ด้วยข้อมูลตัวอย่าง</button>`)
  + (J.length ? '' : `<div class="banner info"><div class="grow"><b>เริ่มต้นใช้งาน:</b> กด "+ เพิ่มตำแหน่งงาน" เพื่อบันทึกงานที่สนใจ หรือ Import ไฟล์ JSON Backup ที่เคยสำรองไว้ ตัวเลขทุกช่องจะคำนวณจากข้อมูลที่คุณบันทึก</div><button class="btn" data-act="go" data-v="backup">Import JSON Backup</button></div>`)
  + `<div class="cards">${cards.map(([k, l, v, c, st]) => `<button class="stat" style="--c:var(${c})" data-act="filterApps" data-stage="${st}" data-testid="card-${k}"><span class="v">${v}</span><span class="l">${esc(l)}</span></button>`).join('')}</div>
  <div class="panel"><div class="panel-head"><h2>Application Pipeline</h2><span class="small muted">จำนวนตามสถานะปัจจุบัน · กดเพื่อดูรายชื่อ</span></div>
    <div class="funnel">${KANBAN_COLS.slice(0, 7).map(c => { const n = J.filter(j => c.statuses.includes(j.status)).length; return `<button class="fstep" style="--c:var(--${c.color === 'grey' ? 'line-strong' : c.color === 'blue' ? 'accent' : c.color})" data-act="filterApps" data-col="${c.id}" data-testid="pipe-${c.id}"><div class="v">${n}</div><div class="l">${esc(c.label)}</div></button>`; }).join('')}</div></div>
  <div class="grid g2">
    <div class="panel"><div class="panel-head"><h2>ใกล้หมดเขต</h2><button class="btn sm" data-act="go" data-v="deadlines">ดูทั้งหมด</button></div>${upcomingDl.length ? `<div class="dl-list">${upcomingDl.map(({ j, i }) => dlItem(j, i)).join('')}</div>` : '<div class="muted small">ไม่มีงานที่ระบุวันหมดเขตในอนาคต</div>'}</div>
    <div class="panel"><div class="panel-head"><h2>นัดหมาย 14 วันข้างหน้า</h2><button class="btn sm" data-act="go" data-v="calendar">ปฏิทิน</button></div>${evs.length ? `<div class="dl-list">${evs.map(evItem).join('')}</div>` : '<div class="muted small">ยังไม่มีวันสอบ สัมภาษณ์ หรือ Follow-up ใน 14 วันข้างหน้า</div>'}</div>
  </div>
  <div class="panel"><div class="panel-head"><h2>Application Analytics</h2><span class="small muted">คำนวณจากข้อมูลจริงเท่านั้น</span></div>
    <div class="grid g3" style="margin-bottom:14px">
      <div class="note"><b>อัตราการได้สัมภาษณ์</b><div class="score-big" data-testid="rate-interview">${rate(iv.length, ap.length)}</div>${iv.length} จาก ${ap.length} ตำแหน่งที่สมัคร</div>
      <div class="note"><b>อัตราผ่านสัมภาษณ์ → Offer</b><div class="score-big" data-testid="rate-pass">${rate(iv.filter(reachedOffer).length, iv.length)}</div>${iv.filter(reachedOffer).length} จาก ${iv.length} ตำแหน่งที่ได้สัมภาษณ์</div>
      <div class="note"><b>อัตราการได้รับ Offer</b><div class="score-big" data-testid="rate-offer">${rate(of.length, ap.length)}</div>${of.length} จาก ${ap.length} ตำแหน่งที่สมัคร</div>
    </div>
    <h3 style="margin-bottom:6px">จำนวนงานที่สมัครและ Offer รายเดือน (12 เดือนล่าสุด)</h3>${monthlyChart()}
    <div class="grid g3" style="margin-top:14px">
      <div><h3 style="margin-bottom:8px">บริษัทที่สมัครมากที่สุด</h3>${barList(countBy(ap, j => j.company))}</div>
      <div><h3 style="margin-bottom:8px">ประเภทงานที่สนใจมากที่สุด</h3>${barList(countBy(J, j => j.careerCategory ? catLabel(j.careerCategory) : j.position), '--violet')}</div>
      <div><h3 style="margin-bottom:8px">จังหวัดที่สมัครมากที่สุด</h3>${barList(countBy(ap, j => j.location), '--teal')}</div>
    </div>
    <h3 style="margin:14px 0 6px">ประเภทงานไหนได้สัมภาษณ์/Offer มากที่สุด</h3>
    ${byCat.length || byOrg.length ? `<div class="table-wrap"><table><thead><tr><th>กลุ่ม</th><th>สมัคร</th><th>ได้สัมภาษณ์</th><th>% สัมภาษณ์</th><th>Offer</th><th>% Offer</th></tr></thead><tbody>${[...byCat.map(r => ['อาชีพ: ' + r[0], ...r.slice(1)]), ...byOrg.map(r => ['องค์กร: ' + r[0], ...r.slice(1)])].map(([l, a, i, o]) => `<tr><td>${esc(l)}</td><td class="num">${a}</td><td class="num">${i}</td><td class="num">${rate(i, a)}</td><td class="num">${o}</td><td class="num">${rate(o, a)}</td></tr>`).join('')}</tbody></table></div><p class="small muted">ระบุ "กลุ่มอาชีพ" และ "ประเภทองค์กร" ในแต่ละตำแหน่งเพื่อให้ตารางนี้แม่นยำ ตัวเลขน้อยกว่า 5 รายการยังไม่ควรใช้สรุปแนวโน้ม</p>` : '<div class="muted small">ยังไม่มีตำแหน่งที่สมัครแล้ว</div>'}
  </div>
  ${backupMiniPanel()}`;
};
function backupMiniPanel() {
  const lb = state.meta.lastBackupAt;
  return `<div class="panel"><div class="panel-head"><h2>สถานะข้อมูล</h2><button class="btn sm" data-act="go" data-v="backup">Data Backup & Restore</button></div>
  <dl class="kv"><dt>ที่เก็บข้อมูล</dt><dd>${esc(storageLabel())}</dd><dt>บันทึกล่าสุด</dt><dd>${fmtDT(state.meta.lastSaved)}</dd><dt>สำรองข้อมูลล่าสุด</dt><dd>${lb ? fmtDT(lb) : '<span style="color:var(--red)">ยังไม่เคยสำรอง</span>'}</dd><dt>จำนวนรายการ</dt><dd>${totalRecords()} (ตำแหน่งงาน ${state.jobs.length} · งาน ${state.tasks.length})</dd></dl></div>`;
}
function dlItem(j, i) { return `<div class="dl-item" style="--c:var(--${i.color === 'grey' ? 'line-strong' : i.color})" data-act="editJob" data-id="${j.id}"><div class="t"><b>${esc(j.position)}</b><span class="small muted">${esc(j.company)} · หมดเขต ${fmtD(j.deadline)}</span></div>${statusPill(j.status)}<span class="pill ${i.color}">${esc(i.label)}</span></div>`; }
function evItem(e) { const [l, c] = EVENT_TYPES[e.type] || EVENT_TYPES.custom; return `<div class="dl-item" style="--c:var(--${c === 'grey' ? 'line-strong' : c === 'blue' ? 'accent' : c})" ${e.jobId ? `data-act="editJob" data-id="${e.jobId}"` : e.eventId ? `data-act="editRec" data-coll="events" data-id="${e.eventId}"` : e.taskId ? `data-act="editRec" data-coll="tasks" data-id="${e.taskId}"` : ''}><div class="t"><b>${esc(e.title)}</b><span class="small muted">${fmtD(e.date)}${e.sub ? ' · ' + esc(e.sub) : ''}</span></div><span class="pill ${c}">${esc(l)}</span></div>`; }

/* ---------- applications ---------- */
function filteredJobs(base) {
  const a = ui.app; const q = norm(a.q);
  let L = (base || state.jobs).filter(j => {
    if (q && !norm([j.jobCode, j.company, j.position, j.location, j.industry, j.notes, j.orgType].join(' ')).includes(q)) return false;
    if (a.status && j.status !== a.status) return false;
    if (a.col) { const c = KANBAN_COLS.find(c => c.id === a.col); if (c && !c.statuses.includes(j.status)) return false; }
    if (a.orgType && j.orgType !== a.orgType) return false;
    if (a.cat && j.careerCategory !== a.cat) return false;
    if (a.emp && j.employmentType !== a.emp) return false;
    if (a.lvl === 'newgrad' && !isNewGradJob(j)) return false;
    if (a.lvl && a.lvl !== 'newgrad' && j.level !== a.lvl) return false;
    if (a.stage && !stageFilter(a.stage)(j)) return false;
    return true;
  });
  const s = a.sort;
  const by = { deadline: (x, y) => (daysUntil(x.deadline) ?? 1e9) - (daysUntil(y.deadline) ?? 1e9), updated: (x, y) => (y.updatedAt || '').localeCompare(x.updatedAt || ''), company: (x, y) => (x.company || '').localeCompare(y.company || '', 'th'), fit: (x, y) => (fitTotal(y) ?? -1) - (fitTotal(x) ?? -1), status: (x, y) => STATUSES.findIndex(s => s.id === x.status) - STATUSES.findIndex(s => s.id === y.status), code: (x, y) => (x.jobCode || '').localeCompare(y.jobCode || '') };
  return L.sort(by[s] || by.deadline);
}
function appToolbar() {
  const a = ui.app;
  return `<div class="toolbar">
    <input type="search" id="appQ" data-inp="appQ" placeholder="ค้นหาบริษัท ตำแหน่ง จังหวัด Job ID…" value="${esc(a.q)}" aria-label="ค้นหาใบสมัคร">
    <select data-chg="appF" data-f="status" aria-label="กรองสถานะ"><option value="">ทุกสถานะ</option>${STATUSES.map(s => `<option value="${s.id}" ${a.status === s.id ? 'selected' : ''}>${esc(s.th)}</option>`).join('')}</select>
    <select data-chg="appF" data-f="orgType" aria-label="กรองประเภทองค์กร"><option value="">ทุกประเภทองค์กร</option>${ORG_TYPES.map(o => `<option ${a.orgType === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>
    <select data-chg="appF" data-f="cat" aria-label="กรองกลุ่มอาชีพ"><option value="">ทุกกลุ่มอาชีพ</option>${CAREER_CATS.map(c => `<option value="${c.id}" ${a.cat === c.id ? 'selected' : ''}>${esc(c.th)}</option>`).join('')}</select>
    <select data-chg="appF" data-f="lvl" aria-label="กรองระดับตำแหน่ง" data-testid="filter-level"><option value="">ทุกระดับตำแหน่ง</option><option value="newgrad" ${a.lvl === 'newgrad' ? 'selected' : ''}>★ เฉพาะที่รับ New Graduate</option>${LEVELS.map(o => `<option ${a.lvl === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>
    <select data-chg="appF" data-f="emp" aria-label="กรองประเภทการจ้าง"><option value="">ทุกประเภทการจ้าง</option>${EMP_TYPES.map(o => `<option ${a.emp === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>
    <select data-chg="appF" data-f="sort" aria-label="เรียงลำดับ">${[['deadline','เรียง: วันหมดเขตใกล้สุด'],['updated','เรียง: แก้ไขล่าสุด'],['company','เรียง: ชื่อบริษัท'],['fit','เรียง: คะแนนเหมาะสม'],['status','เรียง: สถานะ'],['code','เรียง: Job ID']].map(([v, l]) => `<option value="${v}" ${a.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <div class="chips" role="group" aria-label="มุมมอง">${[['table','Table'],['kanban','Kanban']].map(([m, l]) => `<button class="chip" data-act="appMode" data-mode="${m}" aria-pressed="${a.mode === m}">${l}</button>`).join('')}</div>
  </div>${(a.stage || a.col) ? `<div class="row small"><span class="pill blue">ตัวกรอง: ${esc(a.stage ? STAGE_LABEL[a.stage] : KANBAN_COLS.find(c => c.id === a.col)?.label)}</span><button class="btn sm ghost" data-act="clearAppFilters">ล้างตัวกรอง</button></div>` : ''}`;
}
CHANGES.appF = el => { ui.app[el.dataset.f] = el.value; ui.app.limit = 100; render(); };
INPUTS.appQ = debounce(el => { ui.app.q = el.value; ui.app.limit = 100; renderKeepFocus('appQ'); }, 200);
function jobTable(list) {
  if (!list.length) return emptyBox('ไม่พบรายการ', state.jobs.length ? 'ลองล้างตัวกรองหรือเปลี่ยนคำค้นหา' : 'ยังไม่มีตำแหน่งงานในระบบ', state.jobs.length ? '<button class="btn" data-act="clearAppFilters">ล้างตัวกรอง</button>' : '<button class="btn primary" data-act="newJob">+ เพิ่มตำแหน่งงาน</button> <button class="btn" data-act="loadSamples">ใช้ข้อมูลตัวอย่าง</button>');
  const shown = list.slice(0, ui.app.limit);
  const th = (k, l) => `<th class="sortable" data-act="sortApps" data-sort="${k}">${l}${ui.app.sort === k ? ' ▾' : ''}</th>`;
  return `<div class="table-wrap"><table class="resp" data-testid="jobs-table"><thead><tr>${th('code','Job ID')}${th('company','บริษัท / ตำแหน่ง')}${th('status','สถานะ')}${th('deadline','หมดเขต')}${th('fit','Fit')}<th>สถานที่</th><th>เอกสาร</th>${th('updated','แก้ไขล่าสุด')}<th></th></tr></thead><tbody>
  ${shown.map(j => { const i = deadlineInfo(j); const t = fitTotal(j); const dc = Object.values(j.docs || {}).filter(Boolean).length; return `<tr data-row="${j.id}"><td class="mono small">${esc(j.jobCode)}</td><td><div class="cell-main">${esc(j.position)}</div><div class="small muted">${esc(j.company)}${j.orgType ? ' · ' + esc(j.orgType) : ''}${j.isSample ? ' · <span class="pill yellow">ตัวอย่าง</span>' : ''}</div>${typeof reqBadge === 'function' ? reqBadge(j) : ''}</td>
   <td><select data-chg="jobStatus" data-id="${j.id}" aria-label="สถานะ ${esc(j.jobCode)}">${STATUSES.map(s => `<option value="${s.id}" ${s.id === j.status ? 'selected' : ''}>${esc(s.th)}</option>`).join('')}</select></td>
   <td class="small">${j.deadline ? fmtD(j.deadline) + '<br>' : ''}<span class="pill ${i.color}" data-testid="dl-${j.jobCode}">${esc(i.label)}</span></td>
   <td class="mono">${t == null ? '<span class="faint">—</span>' : t}</td><td class="small">${esc(j.location || '—')}</td><td class="small mono">${dc}/${DOCS.length}</td><td class="small muted">${fmtDT(j.updatedAt).slice(0, -3)}</td>
   <td style="white-space:nowrap"><button class="btn sm" data-act="editJob" data-id="${j.id}">แก้ไข</button><button class="icon-btn" data-act="dupJob" data-id="${j.id}" title="ทำสำเนา" aria-label="ทำสำเนา">⧉</button><button class="icon-btn" data-act="delJob" data-id="${j.id}" title="ลบ" aria-label="ลบ ${esc(j.jobCode)}">🗑</button></td></tr>`; }).join('')}
  </tbody></table></div>${list.length > shown.length ? `<div class="row"><span class="muted small">แสดง ${shown.length} จาก ${list.length}</span><button class="btn sm" data-act="appMore">แสดงเพิ่มอีก 100</button></div>` : `<div class="small muted">ทั้งหมด ${list.length} รายการ</div>`}`;
}
function kanban(list) {
  return `<div class="kanban" data-testid="kanban">${KANBAN_COLS.map(c => { const items = list.filter(j => c.statuses.includes(j.status)); return `<div class="kcol" data-drop="${c.id}"><div class="kcol-head" style="--c:var(--${c.color === 'grey' ? 'line-strong' : c.color === 'blue' ? 'accent' : c.color})"><span>${esc(c.label)}</span><span class="mono">${items.length}</span></div>
  ${items.map(j => { const i = deadlineInfo(j); return `<div class="kcard" draggable="true" data-drag="${j.id}"><b>${esc(j.position)}</b><span class="muted">${esc(j.company)}</span><div class="row"><span class="pill ${i.color}">${esc(i.label)}</span>${fitTotal(j) != null ? `<span class="tag">Fit ${fitTotal(j)}</span>` : ''}</div><select data-chg="jobStatus" data-id="${j.id}" aria-label="เปลี่ยนสถานะ">${STATUSES.map(s => `<option value="${s.id}" ${s.id === j.status ? 'selected' : ''}>${esc(s.th)}</option>`).join('')}</select><button class="btn sm" data-act="editJob" data-id="${j.id}">เปิด</button></div>`; }).join('')}</div>`; }).join('')}</div><p class="small muted">ลากการ์ดไปวางในคอลัมน์ หรือเลือกสถานะจากเมนูในการ์ด (บนมือถือ)</p>`;
}
VIEWS.applications = () => {
  const list = filteredJobs();
  return head('My Applications', 'ทุกตำแหน่งที่บันทึกไว้ เพิ่ม แก้ไข ลบ ค้นหา กรอง เรียง และเปลี่ยนสถานะได้ทันที (บันทึกอัตโนมัติ)', `<button class="btn" data-act="exportCSV" data-what="jobs">Export CSV</button><button class="btn primary" data-act="newJob">+ เพิ่มตำแหน่งงาน</button>`)
    + appToolbar() + (ui.app.mode === 'kanban' ? kanban(list) : jobTable(list));
};
AFTER.applications = () => {
  $$('[data-drag]').forEach(c => c.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', c.dataset.drag); }));
  $$('[data-drop]').forEach(col => {
    col.addEventListener('dragover', e => { e.preventDefault(); col.classList.add('over'); });
    col.addEventListener('dragleave', () => col.classList.remove('over'));
    col.addEventListener('drop', e => { e.preventDefault(); col.classList.remove('over'); const id = e.dataTransfer.getData('text/plain'); const c = KANBAN_COLS.find(k => k.id === col.dataset.drop); const j = state.jobs.find(x => x.id === id); if (j && c && !c.statuses.includes(j.status)) setJobStatus(id, c.statuses[0]); });
  });
};
VIEWS.wishlist = () => {
  const list = state.jobs.filter(j => ['wishlist','preparing'].includes(j.status)).sort((a, b) => (daysUntil(a.deadline) ?? 1e9) - (daysUntil(b.deadline) ?? 1e9));
  return head('Job Wishlist', 'ตำแหน่งที่สนใจและกำลังเตรียมเอกสาร เรียงตามวันหมดเขต', `<button class="btn primary" data-act="newJob">+ เพิ่มงานที่สนใจ</button>`)
    + (list.length ? `<div class="cgrid">${list.map(j => { const i = deadlineInfo(j); const t = fitTotal(j); const [rec, rc] = fitRecommendation(t); const dc = Object.values(j.docs || {}).filter(Boolean).length; return `<div class="ccard"><div class="row">${statusPill(j.status)}<span class="pill ${i.color}">${esc(i.label)}</span></div><h3>${esc(j.position)}</h3><div class="th">${esc(j.company)}${j.location ? ' · ' + esc(j.location) : ''}</div><div class="small">Fit: <b>${t == null ? '—' : t + '/100'}</b> <span class="pill ${rc}">${esc(rec)}</span></div><div class="small muted">เอกสารพร้อม ${dc}/${DOCS.length}${j.qualMissing ? ' · ขาด: ' + esc(j.qualMissing.slice(0, 60)) : ''}</div>${typeof reqBadge === 'function' && j.reqs && j.reqs.length ? `<div class="req-card">${reqBadge(j)}${reqSummary(j).noMust + reqSummary(j).noPlus ? `<div class="small muted" style="margin-top:4px">ยังไม่ตรง:</div>${reqListHTML(j, { onlyNo: true, limit: 4 })}` : ''}</div>` : ''}<div class="acts"><button class="btn sm" data-act="editJob" data-id="${j.id}">เปิด/แก้ไข</button>${j.status === 'wishlist' ? `<button class="btn sm" data-act="quickStatus" data-id="${j.id}" data-s="preparing">→ เตรียมเอกสาร</button>` : ''}<button class="btn sm primary" data-act="quickStatus" data-id="${j.id}" data-s="applied">→ สมัครแล้ว</button></div></div>`; }).join('')}</div>` : emptyBox('ยังไม่มีงานใน Wishlist', 'เพิ่มจาก Career Explorer หรือกด "+ เพิ่มงานที่สนใจ"'));
};
ACTIONS.quickStatus = el => setJobStatus(el.dataset.id, el.dataset.s);

/* ---------- deadlines ---------- */
VIEWS.deadlines = () => {
  const f = ui.dl.filter;
  const base = state.jobs.filter(j => f === 'all' ? true : !CLOSED_STATUSES.includes(j.status) && (f === 'notapplied' ? !isApplied(j) : true));
  const B = [['today','หมดเขตวันนี้','red'],['d1_3','เหลือ 1–3 วัน','red'],['d4_7','เหลือ 4–7 วัน','orange'],['d8_14','เหลือ 8–14 วัน','yellow'],['d15','เหลือมากกว่า 14 วัน','green'],['expired','หมดเขตแล้ว','grey'],['none','ไม่ระบุวันหมดเขต','grey']];
  const items = base.map(j => ({ j, i: deadlineInfo(j) })).sort((a, b) => (a.i.d ?? 1e9) - (b.i.d ?? 1e9));
  return head('Deadline Tracker', `จำนวนวันคงเหลือคำนวณจากวันที่ปัจจุบัน (${fmtD(todayISO())}) โดยอัตโนมัติ ถ้าไม่ได้ระบุวันหมดเขตจะแสดง "ไม่ระบุ" และไม่คาดเดา`)
  + `<div class="chips">${[['active','ยังไม่ปิด'],['notapplied','ยังไม่สมัคร'],['all','ทั้งหมด']].map(([k, l]) => `<button class="chip" data-act="dlFilter" data-f="${k}" aria-pressed="${f === k}">${l}</button>`).join('')}</div>
  <div class="legend"><span><i style="background:var(--red)"></i>แดง = ใกล้หมดเขตมาก (0–3 วัน)</span><span><i style="background:var(--orange)"></i>ส้ม = ต้องรีบดำเนินการ (4–7)</span><span><i style="background:var(--yellow)"></i>เหลือง = ควรเตรียมตัว (8–14)</span><span><i style="background:var(--green)"></i>เขียว = ยังมีเวลา (&gt;14)</span></div>`
  + (items.length ? B.map(([k, l, c]) => { const L = items.filter(x => x.i.bucket === k); return L.length ? `<div class="bucket" data-bucket="${k}"><div class="bucket-head"><span class="pill ${c}">${esc(l)}</span><span class="mono small">${L.length}</span></div><div class="dl-list">${L.map(({ j, i }) => dlItem(j, i)).join('')}</div></div>` : ''; }).join('') : emptyBox('ยังไม่มีรายการ', 'เพิ่มตำแหน่งงานและระบุวันหมดเขตเพื่อติดตาม'));
};
ACTIONS.dlFilter = el => { ui.dl.filter = el.dataset.f; render(); };

/* ---------- calendar ---------- */
function allEvents() {
  const E = [];
  const map = [['dateExam','exam'],['dateInterview','interview'],['followUpDate','followup'],['deadline','deadline'],['offerResponseDeadline','offer_reply'],['dateStart','start']];
  state.jobs.forEach(j => map.forEach(([k, type]) => { if (parseD(j[k])) E.push({ date: j[k], type, title: `${EVENT_TYPES[type][0]}: ${j.position}`, sub: j.company, jobId: j.id }); }));
  state.tasks.forEach(t => { if (!t.done && parseD(t.due)) E.push({ date: t.due, type: 'task', title: 'งาน: ' + t.title, sub: (state.jobs.find(j => j.id === t.jobId) || {}).company || '', taskId: t.id }); });
  state.events.forEach(ev => { if (parseD(ev.date)) E.push({ date: ev.date, type: 'custom', title: ev.title + (ev.time ? ' ' + ev.time : ''), sub: (state.jobs.find(j => j.id === ev.jobId) || {}).company || ev.note || '', eventId: ev.id }); });
  return E;
}
VIEWS.calendar = () => {
  const { y, m } = ui.cal; const first = new Date(y, m, 1); const start = new Date(y, m, 1 - ((first.getDay() + 6) % 7));
  const E = allEvents(); const byDay = {}; E.forEach(e => (byDay[e.date] = byDay[e.date] || []).push(e));
  const days = []; for (let i = 0; i < 42; i++) days.push(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  const today = todayISO();
  const monthEv = E.filter(e => e.date.startsWith(y + '-' + pad(m + 1))).sort((a, b) => a.date.localeCompare(b.date));
  return head('Interview & Follow-up Calendar', 'วันสอบ วันสัมภาษณ์ วัน Follow-up วันหมดเขต วันตอบรับ Offer วันเริ่มงาน และงานที่ต้องทำ ดึงจากข้อมูลตำแหน่งงานอัตโนมัติ', `<button class="btn" data-act="addRec" data-coll="events">+ เพิ่มนัดหมาย</button>`)
  + `<div class="row"><button class="btn" data-act="calNav" data-d="-1" aria-label="เดือนก่อน">‹</button><h2 style="min-width:150px;text-align:center">${['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'][m]} ${y}</h2><button class="btn" data-act="calNav" data-d="1" aria-label="เดือนถัดไป">›</button><button class="btn sm" data-act="calNav" data-d="0">วันนี้</button></div>
  <div class="legend">${Object.entries(EVENT_TYPES).map(([, [l, c]]) => `<span><i style="background:var(--${c === 'grey' ? 'grey' : c === 'blue' ? 'accent' : c})"></i>${esc(l)}</span>`).join('')}</div>
  <div class="cal" data-testid="calendar">${['จ.','อ.','พ.','พฤ.','ศ.','ส.','อา.'].map(d => `<div class="dow">${d}</div>`).join('')}
  ${days.map(d => { const k = isoDate(d); const L = byDay[k] || []; return `<div class="day ${d.getMonth() !== m ? 'out' : ''} ${k === today ? 'today' : ''}"><span class="dn">${d.getDate()}</span>${L.slice(0, 3).map(e => { const c = EVENT_TYPES[e.type][1]; const col = c === 'blue' ? 'accent' : c; return `<button class="ev" style="--c:var(--${col});--c-weak:var(--${col === 'accent' ? 'accent-weak' : col + '-weak'})" title="${esc(e.title + ' · ' + e.sub)}" ${e.jobId ? `data-act="editJob" data-id="${e.jobId}"` : e.eventId ? `data-act="editRec" data-coll="events" data-id="${e.eventId}"` : `data-act="editRec" data-coll="tasks" data-id="${e.taskId}"`}>${esc(e.title)}</button>`; }).join('')}${L.length > 3 ? `<span class="small faint">+${L.length - 3}</span>` : ''}</div>`; }).join('')}</div>
  <div class="panel"><div class="panel-head"><h2>รายการในเดือนนี้ (${monthEv.length})</h2></div>${monthEv.length ? `<div class="dl-list">${monthEv.map(evItem).join('')}</div>` : '<div class="muted small">ไม่มีนัดหมายในเดือนนี้</div>'}
  ${state.events.length ? `<h3 style="margin-top:12px">นัดหมายที่เพิ่มเอง</h3><div class="dl-list">${state.events.map(ev => `<div class="row small"><span class="mono">${fmtD(ev.date)}</span><b class="grow">${esc(ev.title)}</b><button class="btn sm" data-act="editRec" data-coll="events" data-id="${ev.id}">แก้ไข</button><button class="icon-btn" data-act="delRec" data-coll="events" data-id="${ev.id}" aria-label="ลบ">🗑</button></div>`).join('')}</div>` : ''}</div>`;
};
ACTIONS.calNav = el => { const d = +el.dataset.d; if (d === 0) { const t = new Date(); ui.cal = { y: t.getFullYear(), m: t.getMonth() }; } else { const n = new Date(ui.cal.y, ui.cal.m + d, 1); ui.cal = { y: n.getFullYear(), m: n.getMonth() }; } render(); };

/* ---------- career explorer ---------- */
function liSearch(q) { return 'https://www.linkedin.com/jobs/search/?keywords=' + encodeURIComponent(q) + '&location=Thailand'; }
VIEWS.explorer = () => {
  const { cat, q } = ui.car; const nq = norm(q);
  const L = state.careers.filter(c => (cat === 'all' || c.cat === cat) && (!nq || norm([c.title, c.th, c.desc, c.skills, c.keywords].join(' ')).includes(nq)));
  const count = id => state.careers.filter(c => c.cat === id).length;
  return head('Career Explorer — เส้นทางอาชีพสำหรับ IE', 'IE ไปได้ไกลกว่าโรงงาน: Data, Banking, Consulting, Energy, Technology, International Business และ Government ข้อมูลนี้เป็นข้อมูลอ้างอิงทั่วไป ไม่ใช่ประกาศรับสมัครงาน', `<button class="btn" data-act="exportCSV" data-what="careers">Export CSV</button><button class="btn primary" data-act="addRec" data-coll="careers" data-prefill='${esc(JSON.stringify({ cat: cat === 'all' ? 'other' : cat }))}'>+ เพิ่มอาชีพ</button>`)
  + `<div class="note">ความเข้ากับวุฒิ IE: <b>✓</b> เข้าได้ด้วยวุฒิ IE · <b>+</b> ต้องเสริมทักษะ/ใบรับรอง · <b>★</b> แข่งสูง ต้องมีผลงานโดดเด่น (อ้างอิงจากคู่มือ First Jobber ของคุณ)</div>
  <div class="toolbar"><input type="search" id="carQ" data-inp="carQ" placeholder="ค้นหาอาชีพ ทักษะ…" value="${esc(q)}" aria-label="ค้นหาอาชีพ"></div>
  <div class="chips"><button class="chip" data-act="carCat" data-c="all" aria-pressed="${cat === 'all'}">ทั้งหมด (${state.careers.length})</button>${CAREER_CATS.map(c => count(c.id) ? `<button class="chip" data-act="carCat" data-c="${c.id}" aria-pressed="${cat === c.id}">${esc(c.en)} (${count(c.id)})</button>` : '').join('')}</div>
  ${cat === 'gov' || cat === 'all' ? `<div class="banner"><div class="grow"><b>ตำแหน่งราชการ/รัฐวิสาหกิจ:</b> ทุกรายการตั้งต้นเป็น "ยังไม่ยืนยันคุณสมบัติ ต้องตรวจประกาศจริง" ระบบจะไม่สรุปว่าคุณมีสิทธิสมัครจนกว่าคุณจะใส่ลิงก์ประกาศที่ยืนยันแล้ว เกณฑ์: 1) รับ IE โดยตรง 2) รับวิศวกรรมศาสตร์ทุกสาขา 3) รับทุกสาขาวิชา 4) ยังไม่ยืนยัน</div></div>` : ''}
  ${L.length ? `<div class="cgrid">${L.map(c => `<div class="ccard"><div class="row"><span class="tag">${esc(catLabel(c.cat))}</span><span class="pill ${c.ieFit === '✓' ? 'green' : c.ieFit === '★' ? 'violet' : 'yellow'}" title="ความเข้ากับวุฒิ IE">IE ${esc(c.ieFit || '?')}</span>${c.govElig ? `<span class="pill ${c.govElig === 'unverified' ? 'orange' : 'green'}">${esc(GOV_ELIG[c.govElig] || c.govElig)}</span>` : ''}${c.builtin ? '' : '<span class="pill blue">เพิ่มเอง</span>'}</div>
    <h3>${esc(c.title)}</h3><div class="th">${esc(c.th)}</div><div class="small">${esc(c.desc)}</div><div class="small muted"><b>ทักษะ:</b> ${esc(c.skills || '—')}</div>${c.govSource ? `<div class="small">ประกาศอ้างอิง: ${linkOrText(c.govSource, 'เปิดประกาศ')} · ตรวจ ${fmtD(c.govChecked)}</div>` : ''}
    <div class="acts"><button class="btn sm" data-act="copy" data-text="${esc(c.title + ' Fresh Graduate Thailand')}">Copy keyword</button><a class="btn sm" href="${esc(liSearch(c.title + ' Thailand'))}" target="_blank" rel="noopener noreferrer">ค้นใน LinkedIn</a><button class="btn sm primary" data-act="newJob" data-prefill='${esc(JSON.stringify({ position: c.title, careerCategory: c.cat }))}'>+ สร้างรายการสมัคร</button><button class="icon-btn" data-act="editRec" data-coll="careers" data-id="${c.id}" aria-label="แก้ไข">✎</button><button class="icon-btn" data-act="delRec" data-coll="careers" data-id="${c.id}" aria-label="ลบ">🗑</button></div></div>`).join('')}</div>` : emptyBox('ไม่พบอาชีพ', 'ลองคำค้นอื่น')}`;
};
ACTIONS.carCat = el => { ui.car.cat = el.dataset.c; render(); };
INPUTS.carQ = debounce(el => { ui.car.q = el.value; renderKeepFocus('carQ'); }, 200);

/* ---------- keywords ---------- */
VIEWS.keywords = () => {
  const { cat, q } = ui.kw; const nq = norm(q);
  const L = state.keywords.filter(k => (cat === 'all' || k.cat === cat) && (!nq || norm(k.text + ' ' + k.group).includes(nq)));
  const groups = [...new Set(L.map(k => k.group))];
  return head('Job Search Keywords', `คลังคำค้นหา ${state.keywords.length} คำ สำหรับ LinkedIn, Facebook, JobThai, JobsDB และเว็บไซต์บริษัท ทุกคำมีปุ่ม Copy`, `<button class="btn" data-act="exportCSV" data-what="keywords">Export CSV</button><button class="btn primary" data-act="addRec" data-coll="keywords">+ เพิ่มคำค้นหา</button>`)
  + `<div class="toolbar"><input type="search" id="kwQ" data-inp="kwQ" placeholder="ค้นหาคำค้น…" value="${esc(q)}" aria-label="ค้นหาคำค้น"></div>
  <div class="chips"><button class="chip" data-act="kwCat" data-c="all" aria-pressed="${cat === 'all'}">ทั้งหมด</button>${CAREER_CATS.filter(c => state.keywords.some(k => k.cat === c.id)).map(c => `<button class="chip" data-act="kwCat" data-c="${c.id}" aria-pressed="${cat === c.id}">${esc(c.en)}</button>`).join('')}</div>
  <div class="note">ลิงก์ "ค้นใน…" เปิดหน้าค้นหาของเว็บนั้นด้วยคำค้นนี้ (LinkedIn/Indeed) หรือค้นผ่าน Google แบบจำกัดเว็บไซต์ (JobThai/JobsDB) ไม่ใช่ลิงก์ประกาศงาน</div>
  ${groups.length ? groups.map(g => { const ks = L.filter(k => k.group === g); return `<div class="panel"><div class="panel-head"><h2>${esc(g)}</h2><button class="btn sm" data-act="copy" data-text="${esc(ks.map(k => k.text).join('\n'))}">Copy ทั้งกลุ่ม (${ks.length})</button></div><div class="kw-grid">${ks.map(k => `<div class="kw"><span class="k">${esc(k.text)} <span class="faint small">${esc(k.lang || '')}</span></span><button class="btn sm" data-act="copy" data-text="${esc(k.text)}">Copy</button><button class="icon-btn" data-act="kwLinks" data-id="${k.id}" aria-label="ค้นหาในเว็บไซต์" title="ค้นหาในเว็บไซต์">↗</button><button class="icon-btn" data-act="editRec" data-coll="keywords" data-id="${k.id}" aria-label="แก้ไข">✎</button><button class="icon-btn" data-act="delRec" data-coll="keywords" data-id="${k.id}" aria-label="ลบ">🗑</button></div>`).join('')}</div></div>`; }).join('') : emptyBox('ไม่พบคำค้น', 'ลองคำอื่น หรือเพิ่มคำค้นใหม่')}`;
};
ACTIONS.kwCat = el => { ui.kw.cat = el.dataset.c; render(); };
INPUTS.kwQ = debounce(el => { ui.kw.q = el.value; renderKeepFocus('kwQ'); }, 200);
ACTIONS.kwLinks = el => {
  const k = state.keywords.find(x => x.id === el.dataset.id); if (!k) return; const e = encodeURIComponent(k.text);
  const links = [['LinkedIn Jobs', liSearch(k.text)], ['Indeed Thailand', 'https://th.indeed.com/jobs?q=' + e], ['Google: JobThai', 'https://www.google.com/search?q=' + e + '+site%3Ajobthai.com'], ['Google: JobsDB', 'https://www.google.com/search?q=' + e + '+site%3Ath.jobsdb.com'], ['Google: Facebook', 'https://www.google.com/search?q=' + e + '+site%3Afacebook.com'], ['Google ทั่วไป', 'https://www.google.com/search?q=' + e]];
  openModal({ title: 'ค้นหา: ' + k.text, narrow: true, body: `<div class="dl-list">${links.map(([l, u]) => `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(l)} ↗</a>`).join('')}</div><p class="small muted">เปิดในแท็บใหม่ ระบบไม่ได้ส่งข้อมูลส่วนตัวของคุณไปกับลิงก์ นอกจากคำค้นนี้</p>` });
};

/* ---------- channels ---------- */
VIEWS.channels = () => {
  const { q, group } = ui.ch; const nq = norm(q);
  const groups = [...new Set(state.channels.map(c => c.group).filter(Boolean))];
  const L = state.channels.filter(c => (!group || c.group === group) && (!nq || norm(Object.values(c).join(' ')).includes(nq)));
  return head('Job Search Channels', 'ช่องทางหางานพร้อมวิธีค้นหา URL ที่ระบุเป็นหน้าหลักของแพลตฟอร์มที่รู้จักกันทั่วไป ระบบนี้ <b>ยังไม่ได้ตรวจสอบ URL ออนไลน์</b> กรุณาเปิดตรวจและบันทึกวันที่ตรวจเอง ถ้าไม่ทราบ URL แน่นอนจะเว้นไว้', `<button class="btn" data-act="exportCSV" data-what="channels">Export CSV</button><button class="btn primary" data-act="addRec" data-coll="channels">+ เพิ่มช่องทาง</button>`)
  + `<div class="toolbar"><input type="search" id="chQ" data-inp="chQ" placeholder="ค้นหาช่องทาง…" value="${esc(q)}" aria-label="ค้นหาช่องทาง"><select data-chg="chGroup" aria-label="กลุ่ม"><option value="">ทุกกลุ่ม</option>${groups.map(g => `<option ${g === group ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></div>
  <div class="table-wrap"><table class="resp"><thead><tr><th>แพลตฟอร์ม</th><th>URL</th><th>ประเภทงาน / บริษัท</th><th>Keyword ที่ควรค้นหา</th><th>วิธีค้นหา</th><th>หมายเหตุ</th><th></th></tr></thead><tbody>
  ${L.map(c => `<tr><td><div class="cell-main">${esc(c.name)}</div><span class="tag">${esc(c.group)}</span></td><td class="small">${c.url ? linkOrText(c.url) + `<div class="faint">${c.urlChecked ? 'ตรวจแล้ว ' + fmtD(c.urlChecked) : 'ยังไม่ได้ตรวจสอบ'}</div>` : '<span class="pill orange">ให้ตรวจสอบ URL</span>'}</td><td class="small">${esc(c.jobTypes)}<div class="muted">${esc(c.companyTypes)}</div></td><td class="small">${c.keywords ? `${esc(c.keywords)} <button class="icon-btn" data-act="copy" data-text="${esc(c.keywords)}" aria-label="Copy">⧉</button>` : '—'}</td><td class="small">${esc(c.how)}</td><td class="small muted">${esc(c.note)}</td><td style="white-space:nowrap"><button class="icon-btn" data-act="editRec" data-coll="channels" data-id="${c.id}" aria-label="แก้ไข">✎</button><button class="icon-btn" data-act="delRec" data-coll="channels" data-id="${c.id}" aria-label="ลบ">🗑</button></td></tr>`).join('')}
  </tbody></table></div>`;
};
INPUTS.chQ = debounce(el => { ui.ch.q = el.value; renderKeepFocus('chQ'); }, 200);
CHANGES.chGroup = el => { ui.ch.group = el.value; render(); };

/* ---------- companies ---------- */
VIEWS.companies = () => {
  const { q, type } = ui.co; const nq = norm(q);
  const L = state.companies.filter(c => (!type || c.type === type) && (!nq || norm([c.name, c.industry, c.province, c.roles, c.origin].join(' ')).includes(nq))).sort((a, b) => a.name.localeCompare(b.name, 'th'));
  const jobCount = n => state.jobs.filter(j => norm(j.company) === norm(n)).length;
  return head('Company Database', `บริษัทที่น่าสนใจสำหรับผู้จบ IE (${state.companies.length} แห่ง) เป็นข้อมูลอ้างอิง ไม่ได้หมายความว่ากำลังเปิดรับสมัคร ลิงก์ Career/LinkedIn/Facebook เว้นไว้ให้คุณใส่หลังตรวจสอบเว็บไซต์ทางการ`, `<button class="btn" data-act="exportCSV" data-what="companies">Export CSV</button><button class="btn primary" data-act="addRec" data-coll="companies">+ เพิ่มบริษัท</button>`)
  + `<div class="toolbar"><input type="search" id="coQ" data-inp="coQ" placeholder="ค้นหาบริษัท อุตสาหกรรม จังหวัด…" value="${esc(q)}" aria-label="ค้นหาบริษัท"><select data-chg="coType" aria-label="ประเภทบริษัท"><option value="">ทุกประเภท</option>${COMPANY_TYPES.map(t => `<option ${t === type ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
  ${L.length ? `<div class="table-wrap"><table class="resp" data-testid="companies-table"><thead><tr><th>บริษัท</th><th>ประเภท / ประเทศ</th><th>Industry</th><th>จังหวัด</th><th>ตำแหน่งที่ IE มีโอกาส</th><th>ลิงก์</th><th>ตำแหน่งที่บันทึก</th><th></th></tr></thead><tbody>
  ${L.map(c => { const n = jobCount(c.name); return `<tr><td><div class="cell-main">${esc(c.name)}</div>${c.builtin ? '' : '<span class="pill blue">เพิ่มเอง</span>'}${c.note ? `<div class="small muted">${esc(c.note)}</div>` : ''}</td><td class="small">${esc(c.type)}<div class="muted">${esc(c.origin)}</div></td><td class="small">${esc(c.industry)}</td><td class="small">${esc(c.province)}</td><td class="small">${esc(c.roles)}</td>
   <td class="small">${c.careerUrl ? linkOrText(c.careerUrl, 'Career') : '<span class="faint">ยังไม่มีข้อมูล</span>'}${c.linkedin ? '<br>' + linkOrText(c.linkedin, 'LinkedIn') : ''}${c.facebook ? '<br>' + linkOrText(c.facebook, 'Facebook') : ''}<br><a href="${esc('https://www.google.com/search?q=' + encodeURIComponent(c.name + ' careers Thailand'))}" target="_blank" rel="noopener noreferrer">ค้นหาเว็บไซต์ทางการ ↗</a></td>
   <td class="small">${n ? `<button class="btn sm" data-act="coJobs" data-name="${esc(c.name)}">${n} ตำแหน่ง</button>` : '<span class="faint">—</span>'}</td>
   <td style="white-space:nowrap"><button class="btn sm" data-act="newJob" data-prefill='${esc(JSON.stringify({ company: c.name, orgType: ORG_TYPES.includes(c.type) ? c.type : '', industry: c.industry }))}'>+ ตำแหน่ง</button><button class="icon-btn" data-act="editRec" data-coll="companies" data-id="${c.id}" aria-label="แก้ไข ${esc(c.name)}">✎</button><button class="icon-btn" data-act="delRec" data-coll="companies" data-id="${c.id}" aria-label="ลบ ${esc(c.name)}">🗑</button></td></tr>`; }).join('')}</tbody></table></div>` : emptyBox('ไม่พบบริษัท', 'ลองคำค้นอื่น หรือเพิ่มบริษัทใหม่')}`;
};
INPUTS.coQ = debounce(el => { ui.co.q = el.value; renderKeepFocus('coQ'); }, 200);
CHANGES.coType = el => { ui.co.type = el.value; render(); };
ACTIONS.coJobs = el => { Object.assign(ui.app, { q: el.dataset.name, status: '', col: '', orgType: '', cat: '', emp: '', stage: '' }); go('applications'); };

/* ---------- profile ---------- */
const PROFILE_FIELDS = [['name','ชื่อ-นามสกุล'],['degree','วุฒิ'],['major','สาขา'],['university','มหาวิทยาลัย'],['status','สถานะ'],['graduation','Expected Graduation'],['gpa','GPA'],['experience','ประสบการณ์'],['experienceYears','ประสบการณ์ทำงานเต็มเวลา (ปี, ไม่นับฝึกงาน)'],['age','อายุ (ปี)'],['gender','เพศ'],['english','ภาษาอังกฤษ'],['toeicScore','คะแนน TOEIC ปัจจุบัน'],['toeicTarget','เป้าหมาย TOEIC'],['chinese','ภาษาจีน'],['japanese','ภาษาญี่ปุ่น'],['expectedSalary','เงินเดือนที่คาดหวัง'],['preferredLocations','พื้นที่ที่สนใจ'],['email','อีเมล'],['phone','เบอร์โทร'],['linkedin','LinkedIn']];
VIEWS.profile = () => {
  const p = state.profile;
  const list = (key, label) => `<div class="panel"><div class="panel-head"><h2>${label}</h2><span class="small muted">${p[key].length} รายการ</span></div><div class="list-chips">${p[key].map((s, i) => `<span class="tag">${esc(s)}<button data-act="profDel" data-key="${key}" data-i="${i}" aria-label="ลบ ${esc(s)}">✕</button></span>`).join('')}</div><div class="row" style="margin-top:10px"><input type="text" id="add_${key}" placeholder="เพิ่ม${label}…" style="flex:1 1 200px" aria-label="เพิ่ม${label}"><button class="btn" data-act="profAdd" data-key="${key}">เพิ่ม</button></div></div>`;
  return head('My Career Profile', 'แก้ไขได้ทุกช่อง บันทึกอัตโนมัติเมื่อออกจากช่อง ข้อมูลนี้ใช้อ้างอิงเท่านั้น ไม่ได้ใช้จำกัดการค้นหาอาชีพ')
  + `<div class="panel"><div class="fgrid">${PROFILE_FIELDS.map(([k, l]) => `<label class="f" for="p_${k}"><span>${esc(l)}</span><input type="text" id="p_${k}" data-chg="prof" data-k="${k}" value="${esc(p[k])}"></label>`).join('')}<label class="f wide" for="p_notes"><span>หมายเหตุ / เป้าหมายระยะยาว</span><textarea id="p_notes" data-chg="prof" data-k="notes">${esc(p.notes)}</textarea></label></div><p class="small muted" style="margin-bottom:0">แก้ไขล่าสุด ${fmtDT(p.updatedAt)}</p></div>
  <div class="grid g2">${list('skills', 'ทักษะ')}${list('goals', 'เป้าหมาย')}</div>`;
};
CHANGES.prof = el => { state.profile[el.dataset.k] = el.value.trim(); state.profile.updatedAt = nowISO(); commit('บันทึกโปรไฟล์แล้ว', { noRender: true }); };
ACTIONS.profAdd = el => { const k = el.dataset.key; const inp = $('#add_' + k); const v = inp.value.trim(); if (!v) return; if (state.profile[k].some(x => norm(x) === norm(v))) { toast('มีอยู่แล้ว', true); return; } state.profile[k].push(v); state.profile.updatedAt = nowISO(); commit('เพิ่มแล้ว'); };
ACTIONS.profDel = el => { const k = el.dataset.key; state.profile[k].splice(+el.dataset.i, 1); state.profile.updatedAt = nowISO(); commit('ลบแล้ว'); };

/* ---------- tasks ---------- */
VIEWS.tasks = () => {
  const { filter, job } = ui.task;
  const today = todayISO();
  let L = state.tasks.filter(t => (!job || t.jobId === job) && (filter === 'all' || (filter === 'open' && !t.done) || (filter === 'done' && t.done) || (filter === 'overdue' && !t.done && t.due && t.due < today)));
  const pr = { high: 0, medium: 1, low: 2 };
  L.sort((a, b) => (a.done - b.done) || ((a.due || '9999').localeCompare(b.due || '9999')) || ((pr[a.priority] ?? 1) - (pr[b.priority] ?? 1)));
  return head('Application Task Manager', 'To-do สำหรับแต่ละบริษัท/ตำแหน่ง เพิ่ม แก้ไข ลบ กำหนดวัน เลือกความสำคัญ และทำเครื่องหมายเสร็จ', `<button class="btn" data-act="exportCSV" data-what="tasks">Export CSV</button><button class="btn primary" data-act="addRec" data-coll="tasks">+ เพิ่มงาน</button>`)
  + `<div class="toolbar"><div class="chips">${[['open','ยังไม่เสร็จ'],['overdue','เลยกำหนด'],['done','เสร็จแล้ว'],['all','ทั้งหมด']].map(([k, l]) => `<button class="chip" data-act="taskF" data-f="${k}" aria-pressed="${filter === k}">${l}</button>`).join('')}</div><select data-chg="taskJob" aria-label="กรองตามตำแหน่ง"><option value="">ทุกตำแหน่ง</option>${state.jobs.map(j => `<option value="${j.id}" ${j.id === job ? 'selected' : ''}>${esc(j.company + ' · ' + j.position)}</option>`).join('')}</select></div>
  <div class="row small"><span class="muted">เพิ่มด่วน:</span>${TASK_TEMPLATES.map(t => `<button class="chip" data-act="addRec" data-coll="tasks" data-prefill='${esc(JSON.stringify({ title: t, jobId: job, priority: 'medium' }))}'>${esc(t)}</button>`).join('')}</div>
  ${L.length ? `<div class="dl-list" data-testid="task-list">${L.map(t => { const j = state.jobs.find(x => x.id === t.jobId); const p = PRIORITIES.find(x => x[0] === t.priority) || PRIORITIES[1]; const od = !t.done && t.due && t.due < today; return `<div class="task ${t.done ? 'done' : ''}"><input type="checkbox" data-chg="taskDone" data-id="${t.id}" ${t.done ? 'checked' : ''} aria-label="ทำเสร็จ: ${esc(t.title)}"><div class="grow" style="min-width:0"><div class="tt">${esc(t.title)}</div><div class="small muted">${j ? esc(j.company + ' · ' + j.position) : 'ไม่เชื่อมกับตำแหน่ง'}${t.note ? ' · ' + esc(t.note) : ''}</div></div><span class="pill ${p[2]}">${esc(p[1])}</span><span class="small ${od ? '' : 'muted'}" style="${od ? 'color:var(--red);font-weight:600' : ''}">${t.due ? fmtD(t.due) : 'ไม่มีกำหนด'}</span><button class="icon-btn" data-act="editRec" data-coll="tasks" data-id="${t.id}" aria-label="แก้ไข">✎</button><button class="icon-btn" data-act="delRec" data-coll="tasks" data-id="${t.id}" aria-label="ลบ">🗑</button></div>`; }).join('')}</div>` : emptyBox('ไม่มีงานในมุมมองนี้', 'กด "+ เพิ่มงาน" หรือเลือกงานด่วนด้านบน')}`;
};
ACTIONS.taskF = el => { ui.task.filter = el.dataset.f; render(); };
CHANGES.taskJob = el => { ui.task.job = el.value; render(); };
CHANGES.taskDone = el => { const t = state.tasks.find(x => x.id === el.dataset.id); if (!t) return; t.done = el.checked; t.doneAt = el.checked ? nowISO() : ''; t.updatedAt = nowISO(); commit(t.done ? 'ทำเครื่องหมายเสร็จแล้ว' : 'ยกเลิกเครื่องหมายเสร็จ'); };

/* ---------- global search ---------- */
VIEWS.search = () => {
  const q = norm(ui.q);
  if (!q) return head('ค้นหา', 'พิมพ์คำค้นในช่องด้านบน');
  const R = [];
  state.jobs.forEach(j => { if (norm([j.jobCode, j.company, j.position, j.location, j.notes].join(' ')).includes(q)) R.push(['ตำแหน่งงาน', j.position + ' · ' + j.company, `data-act="editJob" data-id="${j.id}"`]); });
  state.companies.forEach(c => { if (norm([c.name, c.industry, c.roles].join(' ')).includes(q)) R.push(['บริษัท', c.name + ' · ' + (c.industry || ''), `data-act="editRec" data-coll="companies" data-id="${c.id}"`]); });
  state.careers.forEach(c => { if (norm([c.title, c.th, c.desc].join(' ')).includes(q)) R.push(['อาชีพ', c.title + ' · ' + c.th, `data-act="editRec" data-coll="careers" data-id="${c.id}"`]); });
  state.keywords.forEach(k => { if (norm(k.text).includes(q)) R.push(['คำค้นหา', k.text, `data-act="copy" data-text="${esc(k.text)}"`]); });
  state.tasks.forEach(t => { if (norm(t.title + ' ' + t.note).includes(q)) R.push(['งาน', t.title, `data-act="editRec" data-coll="tasks" data-id="${t.id}"`]); });
  state.channels.forEach(c => { if (norm(c.name + ' ' + c.jobTypes).includes(q)) R.push(['ช่องทาง', c.name, `data-act="editRec" data-coll="channels" data-id="${c.id}"`]); });
  return head(`ผลการค้นหา "${esc(ui.q)}"`, `พบ ${R.length} รายการ (คลิกคำค้นหาเพื่อ Copy)`) + (R.length ? `<div class="search-results">${R.slice(0, 200).map(([t, l, a]) => `<div class="sr" ${a}><span class="tag">${esc(t)}</span> ${esc(l)}</div>`).join('')}</div>` : emptyBox('ไม่พบผลลัพธ์', 'ลองคำค้นอื่น'));
};

/* ---------- help / user guide (works offline) ---------- */
VIEWS.help = () => head('Help / คู่มือการใช้งาน', 'อ่านได้แม้ไม่มีอินเทอร์เน็ต') + `
<div class="grid g2">
<div class="panel"><h2>เริ่มต้นใช้งาน</h2><ol class="guide">
<li>ไปที่ <b>My Career Profile</b> ตรวจ GPA ทักษะ และเป้าหมาย (แก้ได้ทุกช่อง บันทึกอัตโนมัติ)</li>
<li>หาไอเดียอาชีพใน <b>Career Explorer</b> แล้วกด "+ สร้างรายการสมัคร"</li>
<li>ใช้ <b>Job Search Keywords</b> กด Copy แล้วไปค้นใน LinkedIn / JobThai / JobsDB</li>
<li>เจอประกาศจริงแล้ว กด <b>+ เพิ่มตำแหน่งงาน</b> ใส่ลิงก์ประกาศและวันหมดเขต</li>
<li>เปลี่ยนสถานะจากตารางหรือ Kanban ระบบเติมวันที่สมัคร/วันที่ได้ Offer ให้อัตโนมัติ</li>
<li>ให้คะแนน <b>Job Fit</b> 7 เกณฑ์ (รวม 100) เพื่อตัดสินใจว่าควรสมัครหรือไม่</li>
<li>ดู <b>Dashboard</b> ว่างานประเภทไหนได้สัมภาษณ์/Offer มากที่สุด</li></ol></div>
<div class="panel"><h2>สำรองข้อมูล (สำคัญที่สุด)</h2><ul class="guide">
<li>ข้อมูลเก็บใน <b>เบราว์เซอร์และเครื่องนี้เท่านั้น</b> ไม่ Sync ระหว่างอุปกรณ์อัตโนมัติ</li>
<li>กด <b>Download Full Backup</b> ทุกสัปดาห์ แล้วเก็บไฟล์ .json ไว้ใน iCloud Drive / Google Drive</li>
<li>ย้ายเครื่อง: เปิดแอปในเครื่องใหม่ → Data Backup &amp; Restore → เลือกไฟล์ JSON → Replace All (เครื่องว่าง) หรือ Merge (มีข้อมูลอยู่แล้ว)</li>
<li>ใช้หลายเครื่องสลับกัน: Export จากเครื่องที่แก้ล่าสุด แล้ว Merge เข้าอีกเครื่อง</li>
<li>CSV ใช้เปิดใน Excel/Sheets เท่านั้น ใช้กู้คืนระบบไม่ได้</li></ul></div>
<div class="panel"><h2>ป้ายสถานะการบันทึก</h2><dl class="kv"><dt>Saved</dt><dd>บันทึกและอ่านกลับมาตรวจแล้ว</dd><dt>Saving…</dt><dd>กำลังบันทึก รอสักครู่ก่อนปิด</dd><dt>Save Failed</dt><dd>บันทึกไม่สำเร็จ ให้ Download Full Backup ทันที</dd><dt>Storage Unavailable</dt><dd>เบราว์เซอร์ไม่ให้เก็บข้อมูล (เช่นโหมดไม่ระบุตัวตน) ข้อมูลจะหายเมื่อปิด</dd></dl></div>
<div class="panel"><h2>ติดตั้งเป็นแอปบนมือถือ</h2><ul class="guide">
<li><b>iPhone/iPad (Safari):</b> ปุ่มแชร์ → "เพิ่มไปยังหน้าจอโฮม" → เปิดจากไอคอนบนหน้าจอโฮม</li>
<li><b>Android (Chrome):</b> เมนู ⋮ → "ติดตั้งแอป" หรือ "เพิ่มลงในหน้าจอหลัก"</li>
<li>แอปที่ติดตั้งบนหน้าจอโฮม กับ Safari/Chrome ปกติ อาจใช้ที่เก็บข้อมูลแยกกัน ถ้าเปิดแล้วเห็นข้อมูลว่าง ให้ Import JSON ล่าสุด</li>
<li>ใช้งานออฟไลน์ได้หลังเปิดแอปครั้งแรกขณะออนไลน์ ลิงก์ค้นหางานและฟอนต์ต้องใช้อินเทอร์เน็ต</li></ul></div>
</div>
<div class="note">ข้อมูลอ้างอิง (อาชีพ บริษัท คำค้น ช่องทาง) ไม่ใช่ประกาศรับสมัครงาน ตำแหน่งราชการทุกรายการ "ยังไม่ยืนยันคุณสมบัติ" จนกว่าคุณจะใส่ลิงก์ประกาศจริง ระบบไม่ส่งข้อมูลของคุณไปเซิร์ฟเวอร์ใด ๆ</div>`;
