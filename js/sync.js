/* ========== Cloud Sync (optional) — Supabase via REST, no SDK ==========
   - Only the Project URL + anon/publishable key are used. Secret / service_role keys are refused.
   - Nothing leaves the device until the user configures sync, ticks consent and signs in.
   - One row per user in table mccc_sync (Row Level Security: each user reads/writes only their row).
   - Three-way merge against the last synced copy (per-record hash), so deletions propagate and
     edits made on different devices are combined. Optimistic concurrency via a version column. */
const SYNC_TABLE = 'mccc_sync';
const SYNC_COLLS = ['jobs', 'tasks', 'events', 'careers', 'keywords', 'channels', 'companies'];
const SYNC_KEY = 'mccc_sync_v1';
const Sync = {
  status: 'off', msg: '', running: false, again: false, timer: null, mem: null,
  get() { try { const v = localStorage.getItem(SYNC_KEY); if (v) return JSON.parse(v); } catch (e) {} return this.mem ? JSON.parse(JSON.stringify(this.mem)) : {}; },
  set(o) { this.mem = o; try { localStorage.setItem(SYNC_KEY, JSON.stringify(o)); } catch (e) {} },
  patch(p) { const o = this.get(); Object.assign(o, p); this.set(o); return o; }
};
class SyncErr extends Error { constructor(kind, msg, status) { super(msg); this.kind = kind; this.status = status; } }

function syncCfg() {
  const st = Sync.get(); const f = window.MCCC_SYNC_CONFIG || {};
  if (st.url && st.key) return { url: st.url, key: st.key, from: 'app' };
  if (f.url && f.anonKey) return { url: String(f.url).replace(/\/+$/, ''), key: f.anonKey, from: 'file' };
  return null;
}
function b64json(part) { let s = part.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return JSON.parse(decodeURIComponent(escape(atob(s)))); }
function syncKeyProblem(k) {
  k = (k || '').trim();
  if (!k) return 'ยังไม่ได้ใส่ key';
  if (/^sb_secret_/.test(k)) return 'นี่คือ Secret key ห้ามใส่ในหน้าเว็บเด็ดขาด ให้ใช้ Publishable key (sb_publishable_...) หรือ anon key แทน';
  if (/^sb_publishable_/.test(k)) return '';
  if (/^eyJ/.test(k)) {
    let p; try { p = b64json(k.split('.')[1]); } catch (e) { return 'อ่าน key ไม่ได้ (คัดลอกมาไม่ครบหรือไม่)'; }
    if (p.role === 'service_role') return 'นี่คือ service_role key (สิทธิ์เต็ม) ห้ามใส่ในหน้าเว็บเด็ดขาด ให้ใช้ anon / public key แทน';
    if (p.role !== 'anon') return 'key นี้ไม่ใช่ anon key';
    return '';
  }
  return 'รูปแบบ key ไม่ถูกต้อง ต้องขึ้นต้นด้วย sb_publishable_ หรือเป็น anon key ที่ขึ้นต้นด้วย eyJ';
}
function syncUrlProblem(u) {
  u = (u || '').trim();
  if (!u) return 'ยังไม่ได้ใส่ Project URL';
  let x; try { x = new URL(u); } catch (e) { return 'URL ไม่ถูกต้อง'; }
  if (x.protocol !== 'https:' && !/^(localhost|127\.0\.0\.1)$/.test(x.hostname)) return 'ต้องเป็น https://';
  return '';
}
function syncReady() { const st = Sync.get(); return !!(syncCfg() && st.session && st.consent); }

/* ---------- HTTP ---------- */
async function sbRaw(path, { method = 'GET', body, token, headers = {} } = {}) {
  const cfg = syncCfg(); if (!cfg) throw new SyncErr('config', 'ยังไม่ได้ตั้งค่า Supabase');
  const h = { apikey: cfg.key, 'Content-Type': 'application/json', ...headers };
  if (token) h.Authorization = 'Bearer ' + token;
  let res;
  try { res = await fetch(cfg.url + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store' }); }
  catch (e) { throw new SyncErr('network', navigator.onLine === false ? 'ออฟไลน์' : 'เชื่อมต่อ Supabase ไม่ได้ (ตรวจ Project URL หรืออินเทอร์เน็ต)'); }
  const txt = await res.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
  if (!res.ok) throw new SyncErr(res.status === 401 ? 'auth' : 'http', syncErrText(j, res.status), res.status);
  return j;
}
function syncErrText(j, status) {
  const raw = (j && (j.msg || j.error_description || j.message || j.error)) || ('HTTP ' + status);
  const code = j && (j.code || j.error_code) || '';
  const map = [
    [/invalid login credentials|invalid_credentials/i, 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'],
    [/email not confirmed|email_not_confirmed/i, 'ยังไม่ได้ยืนยันอีเมล กรุณากดลิงก์ในอีเมลที่ Supabase ส่งไปก่อน'],
    [/already registered|user_already_exists/i, 'อีเมลนี้สมัครไว้แล้ว ให้กด "เข้าสู่ระบบ" แทน'],
    [/password should be|weak_password/i, 'รหัสผ่านสั้นหรือง่ายเกินไป (อย่างน้อย 6 ตัวอักษร)'],
    [/signups not allowed|signup_disabled/i, 'โปรเจกต์นี้ปิดการสมัครบัญชีใหม่ไว้'],
    [/invalid api key|no api key/i, 'API key ไม่ถูกต้อง ตรวจ anon / publishable key อีกครั้ง'],
    [/rate limit|over_email_send_rate_limit|too many/i, 'ส่งคำขอบ่อยเกินไป รอสักครู่แล้วลองใหม่'],
    [/relation .* does not exist|could not find the table|PGRST205|42P01/i, 'ยังไม่ได้สร้างตาราง mccc_sync ใน Supabase (ทำขั้นตอน SQL ในคู่มือ)'],
    [/row-level security|42501/i, 'ถูกปฏิเสธโดย Row Level Security (ตรวจ Policy ตามคู่มือ)'],
    [/jwt expired/i, 'เซสชันหมดอายุ']
  ];
  for (const [re, t] of map) if (re.test(raw) || re.test(code)) return t;
  return String(raw).slice(0, 200);
}
async function syncToken() {
  const st = Sync.get(); const s = st.session; if (!s) throw new SyncErr('auth', 'ยังไม่ได้เข้าสู่ระบบ');
  if (s.expires_at && s.expires_at * 1000 - 60000 > Date.now()) return s.access_token;
  try {
    const r = await sbRaw('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refresh_token } });
    syncSetSession(r); return r.access_token;
  } catch (e) {
    if (e.kind === 'network') throw e;
    Sync.patch({ session: null }); throw new SyncErr('auth', 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่');
  }
}
async function sb(path, opts = {}) {
  let tok = await syncToken();
  try { return await sbRaw(path, { ...opts, token: tok }); }
  catch (e) {
    if (e.kind !== 'auth') throw e;
    const st = Sync.get(); if (st.session) { st.session.expires_at = 0; Sync.set(st); }   // force one refresh, then retry once
    tok = await syncToken(); return sbRaw(path, { ...opts, token: tok });
  }
}
function syncSetSession(r) {
  let user = r.user || null;
  if (!user && r.access_token) { try { const p = b64json(r.access_token.split('.')[1]); user = { id: p.sub, email: p.email }; } catch (e) {} }
  const exp = r.expires_at || (r.expires_in ? Math.floor(Date.now() / 1000) + Number(r.expires_in) : 0);
  Sync.patch({ session: { access_token: r.access_token, refresh_token: r.refresh_token, expires_at: exp, user: user ? { id: user.id, email: user.email } : null } });
}

/* ---------- data shape + merge ---------- */
const H = o => hashStr(JSON.stringify(o));
function syncExtract(s) {
  const o = {}; SYNC_COLLS.forEach(c => o[c] = s[c] || []);
  o.profile = s.profile; o.customCategories = s.customCategories || { industries: [], tags: [] }; o.jobSeq = (s.meta && s.meta.jobSeq) || s.jobSeq || 0;
  return o;
}
function syncFromRemote(doc) {
  const d = doc && doc.data || {};
  const m = migrate({ ...d, meta: { schemaVersion: doc && doc.schemaVersion || 1, jobSeq: d.jobSeq || 0 } });
  const o = syncExtract(m); o.jobSeq = d.jobSeq || 0; return o;
}
function syncBaseOf(x) { const b = { profile: H(x.profile) }; SYNC_COLLS.forEach(c => { b[c] = {}; x[c].forEach(r => b[c][r.id] = H(r)); }); return b; }
function syncMerge(L, R, base) {
  const first = !base; const out = {}; const report = { fromRemote: 0, fromLocal: 0, deleted: 0, conflicts: 0 };
  SYNC_COLLS.forEach(c => {
    const lm = new Map(L[c].map(r => [r.id, r])), rm = new Map(R[c].map(r => [r.id, r])), bm = (base && base[c]) || {};
    const ids = [...rm.keys(), ...[...lm.keys()].filter(id => !rm.has(id))];
    const res = [];
    ids.forEach(id => {
      const l = lm.get(id), r = rm.get(id); let pick;
      if (first) {
        // first sync of this device: never drop the user's own local records; reference data follows the cloud copy
        if (l && r) pick = (l.builtin || (r.updatedAt || '') >= (l.updatedAt || '')) ? r : l;
        else if (r) pick = r;
        else pick = l.builtin && R[c].length ? null : l;
      } else {
        const b = bm[id], lc = (l ? H(l) : undefined) !== b, rc = (r ? H(r) : undefined) !== b;
        if (!lc) pick = r; else if (!rc) pick = l;
        else if (l && r) { report.conflicts++; pick = (l.updatedAt || '') > (r.updatedAt || '') ? l : r; }
        else pick = l || r;        // edited on one device, deleted on the other: keep the edit (no data loss)
      }
      if (pick) { res.push(pick); if (pick === r && l && H(l) !== H(r)) report.fromRemote++; else if (pick === r && !l) report.fromRemote++; else if (pick === l && !r) report.fromLocal++; }
      else if (l) report.deleted++;
    });
    out[c] = res;
  });
  // profile = one record
  if (first) out.profile = R.profile || L.profile;
  else { const b = base.profile, lc = H(L.profile) !== b, rc = H(R.profile) !== b; out.profile = !lc ? R.profile : !rc ? L.profile : ((L.profile.updatedAt || '') > (R.profile.updatedAt || '') ? L.profile : R.profile); }
  const cc = {}; new Set([...Object.keys(L.customCategories || {}), ...Object.keys(R.customCategories || {})]).forEach(k => { cc[k] = [...new Set([...(R.customCategories?.[k] || []), ...(L.customCategories?.[k] || [])])]; });
  out.customCategories = cc;
  // Job IDs created on two devices at the same time: renumber the later one
  let seq = Math.max(L.jobSeq || 0, R.jobSeq || 0); out.jobs.forEach(j => { const m = /JOB-(\d+)/.exec(j.jobCode || ''); if (m) seq = Math.max(seq, +m[1]); });
  const seen = new Set();
  [...out.jobs].sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || '') || a.id.localeCompare(b.id)).forEach(j => {
    if (seen.has(j.jobCode)) { seq++; const k = out.jobs.indexOf(j); out.jobs[k] = { ...j, jobCode: 'JOB-' + String(seq).padStart(4, '0'), updatedAt: nowISO() }; seen.add(out.jobs[k].jobCode); }
    else seen.add(j.jobCode);
  });
  out.jobSeq = seq;
  return { merged: out, report };
}
function syncApply(m) {
  SYNC_COLLS.forEach(c => state[c] = m[c]);
  state.profile = m.profile; state.customCategories = m.customCategories; state.meta.jobSeq = m.jobSeq;
}
function syncDoc(m) { return { app: APP_NAME, appId: APP_ID, appVersion: APP_VERSION, schemaVersion: SCHEMA_VERSION, savedAt: nowISO(), device: syncDevice(), data: m }; }
function syncDevice() { const ua = navigator.userAgent; return (/iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Other') + ' · ' + (ENV_LABEL[ENV] || ENV); }

/* ---------- the sync run ---------- */
async function syncNow(reason) {
  if (!state || !syncReady()) return { ok: false, skipped: true };
  if (Sync.running) { Sync.again = true; return { ok: false, queued: true }; }
  if (navigator.onLine === false) { setSync('offline'); return { ok: false, offline: true }; }
  Sync.running = true; setSync('syncing');
  let result = { ok: false };
  try {
    const st0 = Sync.get(); const uidv = st0.session.user && st0.session.user.id;
    if (!uidv) throw new SyncErr('auth', 'ไม่พบรหัสผู้ใช้ กรุณาเข้าสู่ระบบใหม่');
    const q = `/rest/v1/${SYNC_TABLE}?user_id=eq.${encodeURIComponent(uidv)}`;
    for (let attempt = 0; attempt < 4; attempt++) {
      const st = Sync.get();
      const rev0 = state.meta.rev; const local = syncExtract(state); const lh = H(local);
      const head = await sb(q + '&select=version');
      const rver = head && head[0] ? head[0].version : null;
      if (st.base && rver === st.remoteVersion && lh === st.syncedHash) { result = { ok: true, unchanged: true }; break; }
      let merged = local, report = { fromRemote: 0, fromLocal: 0, deleted: 0, conflicts: 0 }, remoteHash = null;
      if (rver != null) {
        const rows = await sb(q + '&select=doc,version');
        if (!rows || !rows[0]) continue;
        if (rows[0].version !== rver) continue;
        const remote = syncFromRemote(rows[0].doc); remoteHash = H(remote);
        if (!st.base && userRecordCount() > 0) await takeSnapshot('ก่อนซิงก์ครั้งแรกบนเครื่องนี้');
        ({ merged, report } = syncMerge(local, remote, st.base || null));
      }
      const mh = H(merged);
      if (mh !== lh) {
        if (state.meta.rev !== rev0) continue;           // user edited while we were fetching: start over
        syncApply(merged); commit(null, { noRender: true }); render(); await doSaveNow();
      }
      let ver = rver;
      if (mh !== remoteHash) {
        if (rver == null) {
          try { await sb(`/rest/v1/${SYNC_TABLE}`, { method: 'POST', body: { user_id: uidv, doc: syncDoc(merged), version: 1, device: syncDevice() }, headers: { Prefer: 'return=minimal' } }); ver = 1; }
          catch (e) { if (e.status === 409) continue; throw e; }
        } else {
          const up = await sb(q + `&version=eq.${rver}&select=version`, { method: 'PATCH', body: { doc: syncDoc(merged), version: rver + 1, updated_at: new Date().toISOString(), device: syncDevice() }, headers: { Prefer: 'return=representation' } });
          if (!up || !up.length) continue;               // another device wrote first: pull again and merge
          ver = rver + 1;
        }
      }
      Sync.patch({ base: syncBaseOf(merged), remoteVersion: ver, syncedHash: mh, lastSyncAt: nowISO(), lastReport: report, lastError: '' });
      result = { ok: true, report }; break;
    }
    if (!result.ok) throw new SyncErr('busy', 'ข้อมูลถูกแก้ไขพร้อมกันหลายเครื่อง จะลองใหม่อัตโนมัติ');
    setSync('ok');
  } catch (e) {
    const kind = e.kind || 'error';
    Sync.patch({ lastError: e.message || String(e) });
    setSync(kind === 'network' && navigator.onLine === false ? 'offline' : kind === 'auth' ? 'auth' : 'error', e.message || String(e));
    result = { ok: false, error: e.message || String(e), kind };
    if (kind === 'busy') syncSchedule(3000);
  } finally {
    Sync.running = false;
    if (Sync.again) { Sync.again = false; syncSchedule(300); }
  }
  return result;
}
function syncPending() { const st = Sync.get(); return !!(state && syncReady() && (!st.syncedHash || H(syncExtract(state)) !== st.syncedHash)); }
function syncSchedule(ms = 4000) {
  if (!syncReady()) return;
  clearTimeout(Sync.timer);
  if (navigator.onLine === false) { setSync('offline'); return; }
  Sync.timer = setTimeout(() => syncNow('auto'), ms);
}

/* ---------- status UI ---------- */
const SYNC_LABEL = { idle: 'ซิงก์: พร้อม', off: 'ซิงก์: ปิดอยู่', syncing: 'กำลังซิงก์…', ok: 'ซิงก์แล้ว', offline: 'ออฟไลน์ · จะซิงก์เมื่อออนไลน์', error: 'ซิงก์ไม่สำเร็จ', auth: 'ต้องเข้าสู่ระบบใหม่', pending: 'รอซิงก์' };
function setSync(s, msg) { Sync.status = s; Sync.msg = msg || ''; paintSync(); }
function paintSync() {
  let s = Sync.status; if (!syncReady()) s = 'off'; else if (s === 'ok' && syncPending()) s = 'pending';
  const st = Sync.get();
  let pill = document.getElementById('syncPill');
  if (!pill) { const sp = document.getElementById('savePill'); if (!sp) return; pill = document.createElement('button'); pill.id = 'syncPill'; pill.className = 'save-pill sync-pill'; pill.type = 'button'; pill.dataset.act = 'syncOpen'; pill.setAttribute('aria-live', 'polite'); sp.after(pill); }
  pill.hidden = !syncCfg() && s === 'off';
  pill.dataset.s = s === 'ok' ? 'saved' : s === 'syncing' || s === 'pending' ? 'saving' : s === 'off' ? 'idle' : 'failed';
  const t = s === 'ok' && st.lastSyncAt ? `☁ ซิงก์แล้ว ${new Date(st.lastSyncAt).toTimeString().slice(0, 5)}` : '☁ ' + SYNC_LABEL[s];
  pill.innerHTML = `<span class="dot"></span><span class="txt">${esc(t)}</span>`;
  pill.title = Sync.msg || t;
  const box = document.getElementById('syncStatus');
  if (box) box.innerHTML = syncStatusHTML();
}
function syncStatusHTML() {
  const st = Sync.get(); let s = Sync.status; if (!syncReady()) s = 'off'; else if (s === 'ok' && syncPending()) s = 'pending';
  const rep = st.lastReport;
  return `<b data-testid="sync-state" data-s="${s}">${esc(SYNC_LABEL[s])}</b>${Sync.msg ? ` · <span class="${s === 'error' || s === 'auth' ? 'bad' : 'muted'}" data-testid="sync-msg">${esc(Sync.msg)}</span>` : ''}
    <div class="small muted">ซิงก์สำเร็จล่าสุด: ${st.lastSyncAt ? esc(fmtDT(st.lastSyncAt)) : 'ยังไม่เคย'}${rep && st.lastSyncAt ? ` · รับจาก Cloud ${rep.fromRemote} · ส่งจากเครื่องนี้ ${rep.fromLocal} · ลบตามเครื่องอื่น ${rep.deleted}${rep.conflicts ? ` · แก้ไขชนกัน ${rep.conflicts} (ใช้ฉบับที่แก้ล่าสุด)` : ''}` : ''}</div>`;
}

/* ---------- settings panel (inside "สำรอง/กู้คืน · ตั้งค่า") ---------- */
function syncPanelHTML() {
  if (ENV === 'artifact') return `<div class="panel" id="syncPanel"><div class="panel-head"><h2>ซิงก์ข้ามอุปกรณ์ (Supabase)</h2></div><p class="small muted">ใช้ได้ในเวอร์ชัน Web App (GitHub Pages) เท่านั้น ใน Claude Artifact ให้ใช้ Export/Import JSON</p></div>`;
  const cfg = syncCfg(); const st = Sync.get(); const s = st.session;
  let body;
  if (!cfg) {
    body = `<p class="small">ซิงก์ช่วยให้ข้อมูลตรงกันทุกเครื่อง (มือถือ, คอมพิวเตอร์) โดยเก็บสำเนาไว้ใน <b>โปรเจกต์ Supabase ของคุณเอง</b> ต้องสมัคร Supabase และสร้างตารางก่อน ดูคู่มือ <a href="https://github.com/bantita12345lol/my-career-command-center/blob/main/docs/SUPABASE_SETUP.md" target="_blank" rel="noopener noreferrer">SUPABASE_SETUP.md</a></p>
    <div class="fgrid"><label class="f" for="sbUrl"><span>Project URL</span><input id="sbUrl" type="url" inputmode="url" autocomplete="off" placeholder="https://xxxx.supabase.co" data-testid="sb-url"></label>
    <label class="f" for="sbKey"><span>Publishable key หรือ anon public key (ห้ามใช้ secret / service_role)</span><input id="sbKey" type="text" autocomplete="off" spellcheck="false" placeholder="sb_publishable_... หรือ eyJ..." data-testid="sb-key"></label></div>
    <div class="row"><button class="btn primary" data-act="syncSaveCfg" data-testid="sb-save">บันทึกการตั้งค่า</button><span class="small muted">ค่าเหล่านี้เก็บในเครื่องนี้เท่านั้น</span></div><div id="sbCfgErr" class="bad small" data-testid="sb-cfg-err"></div>`;
  } else if (!s) {
    body = `<p class="small muted">เชื่อมกับ <span class="mono">${esc(new URL(cfg.url).host)}</span>${cfg.from === 'file' ? ' (ตั้งค่าจากไฟล์ js/sync-config.js)' : ''}</p>
    <div class="fgrid"><label class="f" for="sbEmail"><span>อีเมล</span><input id="sbEmail" type="email" autocomplete="username" inputmode="email" data-testid="sb-email"></label>
    <label class="f" for="sbPass"><span>รหัสผ่าน (อย่างน้อย 6 ตัว)</span><input id="sbPass" type="password" autocomplete="current-password" data-testid="sb-pass"></label></div>
    <label class="small" style="display:flex;flex-wrap:nowrap;gap:10px;align-items:flex-start"><input type="checkbox" id="sbConsent" data-testid="sb-consent" ${st.consent ? 'checked' : ''} style="width:20px;height:20px;min-height:0;flex:0 0 auto;margin-top:4px"><span>ยินยอมให้ส่งข้อมูลในแอป (ตำแหน่งงาน งาน ปฏิทิน บริษัท อาชีพ Keyword และโปรไฟล์) ไปเก็บในโปรเจกต์ Supabase ข้างต้น เพื่อซิงก์ระหว่างอุปกรณ์ที่เข้าสู่ระบบด้วยบัญชีเดียวกัน (ไม่รวมการตั้งค่าและประวัติ Backup ของเครื่องนี้)</span></label>
    <div class="row"><button class="btn primary" data-act="syncLogin" data-testid="sb-login">เข้าสู่ระบบและเริ่มซิงก์</button><button class="btn" data-act="syncSignup" data-testid="sb-signup">สมัครบัญชีใหม่</button><button class="btn ghost" data-act="syncResetCfg">เปลี่ยนการตั้งค่า Supabase</button></div>
    <div id="sbAuthMsg" class="small" data-testid="sb-auth-msg">${st.authNote ? esc(st.authNote) : ''}</div>`;
  } else {
    body = `<p class="small">เข้าสู่ระบบเป็น <b data-testid="sb-user">${esc(s.user && s.user.email || '')}</b> · <span class="mono small">${esc(new URL(cfg.url).host)}</span></p>
    <div id="syncStatus" role="status">${syncStatusHTML()}</div>
    <p class="small muted">ซิงก์อัตโนมัติ: เมื่อเปิดแอป, หลังแก้ไขข้อมูลประมาณ 4 วินาที, เมื่อกลับมาออนไลน์ และทุก 2 นาทีขณะเปิดแอป · ขณะออฟไลน์ยังใช้งานและบันทึกในเครื่องได้ตามปกติ</p>
    <div class="row"><button class="btn primary" data-act="syncNowBtn" data-testid="sb-sync">ซิงก์ตอนนี้</button><button class="btn" data-act="syncLogout" data-testid="sb-logout">ออกจากระบบ</button><button class="btn" data-act="syncLink">คัดลอกลิงก์ตั้งค่าสำหรับเครื่องอื่น</button><button class="btn danger" data-act="syncDeleteCloud" data-testid="sb-delete-cloud">ลบข้อมูลบน Cloud</button></div>`;
  }
  return `<div class="panel" id="syncPanel" data-testid="sync-panel"><div class="panel-head"><h2>ซิงก์ข้ามอุปกรณ์ (Supabase)</h2><span class="small muted">ไม่บังคับ · JSON Backup ยังใช้ได้เสมอ</span></div>${body}</div>`;
}
(function hookBackupView() {
  const orig = VIEWS.backup;
  VIEWS.backup = () => { const h = orig(); const i = h.indexOf('<div class="panel" id="importPanel">'); return i < 0 ? h + syncPanelHTML() : h.slice(0, i) + syncPanelHTML() + h.slice(i); };
})();
async function syncAuth(kind) {
  const email = ($('#sbEmail') || {}).value?.trim(), pass = ($('#sbPass') || {}).value || '', consent = $('#sbConsent') && $('#sbConsent').checked;
  const out = $('#sbAuthMsg'); const say = (t, bad) => { if (out) { out.textContent = t; out.className = 'small ' + (bad ? 'bad' : 'muted'); } };
  if (!consent) return say('กรุณาติ๊กยินยอมก่อน ระบบจะไม่ส่งข้อมูลออกจากเครื่องหากไม่ได้รับความยินยอม', true);
  if (!/^\S+@\S+\.\S+$/.test(email || '')) return say('อีเมลไม่ถูกต้อง', true);
  if (pass.length < 6) return say('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร', true);
  say(kind === 'signup' ? 'กำลังสมัคร…' : 'กำลังเข้าสู่ระบบ…');
  try {
    const redirect = location.protocol.startsWith('http') ? location.origin + location.pathname : undefined;
    const r = kind === 'signup'
      ? await sbRaw('/auth/v1/signup' + (redirect ? '?redirect_to=' + encodeURIComponent(redirect) : ''), { method: 'POST', body: { email, password: pass } })
      : await sbRaw('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password: pass } });
    if (r && r.access_token) {
      Sync.patch({ consent: true, authNote: '', base: null, remoteVersion: null, syncedHash: null });
      syncSetSession(r); toast('เข้าสู่ระบบแล้ว กำลังซิงก์'); render(); await syncNow('login'); render();
    } else {
      Sync.patch({ consent: true, authNote: `ส่งอีเมลยืนยันไปที่ ${email} แล้ว กดลิงก์ในอีเมล (ลิงก์จะพากลับมาที่แอปนี้) แล้วเข้าสู่ระบบอีกครั้ง` });
      render();
    }
  } catch (e) { say(e.message || String(e), true); }
}
Object.assign(ACTIONS, {
  syncOpen: () => { go('backup'); setTimeout(() => { const p = $('#syncPanel'); if (p) p.scrollIntoView({ block: 'start' }); }, 50); },
  syncSaveCfg: () => {
    const url = $('#sbUrl').value.trim().replace(/\/+$/, ''), key = $('#sbKey').value.trim();
    const err = syncUrlProblem(url) || syncKeyProblem(key);
    if (err) { $('#sbCfgErr').textContent = err; return; }
    Sync.patch({ url, key }); toast('บันทึกการตั้งค่า Supabase แล้ว'); render();
  },
  syncResetCfg: async () => { if (!(await confirmBox('ลบการตั้งค่า Supabase ในเครื่องนี้? (ข้อมูลในแอปไม่ถูกลบ)'))) return; Sync.set({}); setSync('off'); render(); },
  syncLogin: () => syncAuth('login'),
  syncSignup: () => syncAuth('signup'),
  syncNowBtn: async () => { const r = await syncNow('manual'); if (r.ok) toast('ซิงก์เสร็จแล้ว'); else if (r.error) toast('ซิงก์ไม่สำเร็จ: ' + r.error, true); render(); },
  syncLogout: async () => {
    if (!(await confirmBox('ออกจากระบบซิงก์? ข้อมูลในเครื่องนี้ยังอยู่ครบ แต่จะไม่ซิงก์อีกจนกว่าจะเข้าสู่ระบบใหม่'))) return;
    const st = Sync.get(); try { if (st.session) await sbRaw('/auth/v1/logout', { method: 'POST', token: st.session.access_token }); } catch (e) {}
    Sync.patch({ session: null, base: null, remoteVersion: null, syncedHash: null, lastReport: null }); setSync('off'); toast('ออกจากระบบแล้ว'); render();
  },
  syncLink: () => {
    const cfg = syncCfg(); if (!cfg) return;
    const link = location.origin + location.pathname + '#sync-setup=' + btoa(JSON.stringify({ url: cfg.url, key: cfg.key }));
    copyText(link).then(ok => { if (ok) toast('คัดลอกลิงก์แล้ว เปิดลิงก์นี้บนเครื่องอื่นเพื่อใส่การตั้งค่าอัตโนมัติ (ลิงก์ไม่มีรหัสผ่าน)'); });
  },
  syncDeleteCloud: async () => {
    if (!(await confirmBox('ลบข้อมูลของคุณบน Supabase ทั้งหมด? ข้อมูลในเครื่องนี้ไม่ถูกลบ แต่เครื่องอื่นจะไม่ได้รับข้อมูลจาก Cloud อีก (ถ้ายังเข้าสู่ระบบอยู่ เครื่องเหล่านั้นจะส่งข้อมูลของตัวเองขึ้นไปใหม่)', { danger: true, ok: 'ลบบน Cloud' }))) return;
    try {
      const st = Sync.get(); await sb(`/rest/v1/${SYNC_TABLE}?user_id=eq.${encodeURIComponent(st.session.user.id)}`, { method: 'DELETE' });
      Sync.patch({ session: null, base: null, remoteVersion: null, syncedHash: null, lastReport: null });
      try { await sbRaw('/auth/v1/logout', { method: 'POST', token: st.session.access_token }); } catch (e) {}
      setSync('off'); toast('ลบข้อมูลบน Cloud และออกจากระบบแล้ว'); render();
    } catch (e) { toast('ลบไม่สำเร็จ: ' + e.message, true); }
  }
});

/* ---------- links coming back into the app: email confirmation / setup link ---------- */
(function readHashOnLoad() {
  const h = location.hash || '';
  try {
    if (/^#sync-setup=/.test(h)) {
      const o = JSON.parse(atob(decodeURIComponent(h.slice(12))));
      if (!syncUrlProblem(o.url) && !syncKeyProblem(o.key)) { Sync.patch({ url: o.url.replace(/\/+$/, ''), key: o.key, authNote: 'ตั้งค่า Supabase จากลิงก์แล้ว เข้าสู่ระบบด้วยอีเมลและรหัสผ่านเดิม' }); }
      history.replaceState(null, '', location.pathname + location.search + '#backup');
    } else if (/access_token=|error_description=/.test(h)) {
      const p = new URLSearchParams(h.slice(1));
      if (p.get('access_token') && syncCfg()) {
        syncSetSession({ access_token: p.get('access_token'), refresh_token: p.get('refresh_token'), expires_in: p.get('expires_in'), expires_at: Number(p.get('expires_at')) || undefined });
        Sync.patch({ authNote: '', consent: Sync.get().consent || false, base: null, remoteVersion: null, syncedHash: null });
        if (!Sync.get().consent) Sync.patch({ session: null, authNote: 'ยืนยันอีเมลแล้ว กรุณาติ๊กยินยอมและเข้าสู่ระบบ' });
      } else if (p.get('error_description')) Sync.patch({ authNote: 'ลิงก์ยืนยันใช้ไม่ได้: ' + p.get('error_description').replace(/\+/g, ' ') });
      history.replaceState(null, '', location.pathname + location.search + '#backup');
    }
  } catch (e) {}
})();

/* ---------- triggers ---------- */
onAfterSave = () => { paintSync(); if (syncReady() && syncPending()) syncSchedule(4000); };
window.addEventListener('online', () => syncSchedule(500));
window.addEventListener('offline', () => { if (syncReady()) setSync('offline'); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { const st = Sync.get(); if (!st.lastSyncAt || Date.now() - new Date(st.lastSyncAt) > 30000) syncSchedule(300); } });
setInterval(() => { if (document.visibilityState === 'visible') syncSchedule(0); }, 120000);
(function waitBoot(n) { if (window.MCCC && state) { if (syncReady()) { setSync('idle'); syncSchedule(300); } paintSync(); window.MCCC.sync = { Sync, syncNow, syncMerge, syncKeyProblem, syncPending }; return; } if (n < 200) setTimeout(() => waitBoot(n + 1), 100); })(0);
