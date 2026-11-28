/* ===== CORE: constants, utils, storage, state ===== */
const APP_NAME = 'MY CAREER COMMAND CENTER';
const APP_ID = 'mccc';
const APP_VERSION = '1.3.0';
const SCHEMA_VERSION = 1;
const BACKUP_VERSION = '1.0';

const STATUSES = [
  ['wishlist','สนใจสมัคร','Wishlist','grey',0],
  ['preparing','เตรียมเอกสาร','Preparing','blue',1],
  ['applied','สมัครแล้ว','Applied','teal',2],
  ['waiting','รอติดต่อกลับ','Waiting','teal',2],
  ['assessment','ทำแบบทดสอบ','Assessment','violet',3],
  ['written_exam','สอบข้อเขียน','Written Exam','violet',3],
  ['hr_interview','สัมภาษณ์ HR','HR Interview','orange',4],
  ['tech_interview','สัมภาษณ์ Technical','Technical Interview','orange',4],
  ['final_interview','สัมภาษณ์รอบสุดท้าย','Final Interview','orange',4],
  ['offer','ได้รับ Offer','Offer','green',5],
  ['negotiation','ต่อรองเงินเดือน','Negotiation','green',5],
  ['accepted','ตอบรับ Offer','Accepted','green',6],
  ['declined','ปฏิเสธ Offer','Declined','grey',5],
  ['rejected','ไม่ผ่าน','Rejected','red',-1],
  ['withdrawn','ถอนตัว','Withdrawn','grey',-1],
  ['closed','ปิดรับสมัคร','Closed','grey',-1]
].map(([id, th, en, color, rank]) => ({ id, th, en, color, rank }));
const STATUS = Object.fromEntries(STATUSES.map(s => [s.id, s]));
const CLOSED_STATUSES = ['accepted','declined','rejected','withdrawn','closed'];
const KANBAN_COLS = [
  { id: 'wishlist', label: 'Wishlist', statuses: ['wishlist'], color: 'grey' },
  { id: 'preparing', label: 'Preparing', statuses: ['preparing'], color: 'blue' },
  { id: 'applied', label: 'Applied / Waiting', statuses: ['applied','waiting'], color: 'teal' },
  { id: 'assessment', label: 'Assessment / Exam', statuses: ['assessment','written_exam'], color: 'violet' },
  { id: 'interview', label: 'Interview', statuses: ['hr_interview','tech_interview','final_interview'], color: 'orange' },
  { id: 'offer', label: 'Offer / Negotiation', statuses: ['offer','negotiation'], color: 'green' },
  { id: 'accepted', label: 'Accepted', statuses: ['accepted'], color: 'green' },
  { id: 'closed', label: 'ปิดแล้ว (Declined / Rejected / Withdrawn / Closed)', statuses: ['declined','rejected','withdrawn','closed'], color: 'grey' }
];
const ORG_TYPES = ['บริษัทไทย','บริษัทญี่ปุ่น','บริษัทจีน','บริษัทเกาหลี','บริษัทยุโรป','บริษัทอเมริกา','บริษัทอื่น ๆ','รัฐวิสาหกิจ','ราชการ'];
const COMPANY_TYPES = ['บริษัทไทย','บริษัทญี่ปุ่น','บริษัทจีน','บริษัทเกาหลี','บริษัทอเมริกา','บริษัทยุโรป','บริษัทเทคโนโลยี','บริษัทพลังงาน','บริษัทที่ปรึกษา','ธนาคารและสถาบันการเงิน','รัฐวิสาหกิจ','ราชการ','บริษัทอื่น ๆ'];
const EMP_TYPES = ['Full-time','New Graduate / Fresh Graduate','Internship','Contract','Graduate Program','Management Trainee'];
const LEVELS = ['New Graduate / Fresh Graduate','Entry Level / Junior (0–2 ปี)','Graduate Program / Management Trainee','Internship / ฝึกงาน','Experienced (มีประสบการณ์)','Senior / Lead'];
const NEWGRAD_OK = ['รับ New Graduate / จบใหม่','รับจบใหม่ แต่มีประสบการณ์จะพิจารณาพิเศษ','ต้องมีประสบการณ์','ประกาศไม่ระบุ'];
const isNewGradJob = j => /new grad|fresh grad|จบใหม่/i.test([j.level, j.employmentType, j.newGrad].join(' ')) && !/^ต้องมีประสบการณ์$/.test(j.newGrad || '');
const WORK_MODES = ['On-site','Hybrid','Remote'];
const FIT_ME = ['ยังไม่ประเมิน','เหมาะ','อาจจะเหมาะ','ไม่เหมาะ'];
const CHANCE = ['ยังไม่มีข้อมูล','ต่ำ','ปานกลาง','สูง'];
const PRIORITIES = [['high','สูง','red'],['medium','กลาง','orange'],['low','ต่ำ','grey']];
const DOCS = [['resume_th','Resume ภาษาไทย'],['resume_en','Resume ภาษาอังกฤษ'],['cv','CV'],['transcript','Transcript'],['grad_cert','ใบรับรองจบการศึกษา'],['portfolio','Portfolio'],['cover','Cover Letter'],['toeic','TOEIC Certificate'],['hsk','HSK Certificate'],['jlpt','JLPT Certificate'],['id_card','สำเนาบัตรประชาชน'],['house_reg','สำเนาทะเบียนบ้าน'],['photo','รูปถ่าย'],['intern_cert','ใบรับรองการฝึกงาน'],['work_cert','ใบรับรองการทำงาน'],['other','เอกสารอื่น ๆ']];
const FIT_CRITERIA = [['degree','วุฒิการศึกษาตรงตามประกาศ',20],['skills','ทักษะที่มีตรงกับงาน',20],['growth','โอกาสเติบโต',15],['pay','รายได้และสวัสดิการ',15],['interest','ความสนใจในลักษณะงาน',15],['env','สภาพแวดล้อมและสถานที่ทำงาน',10],['lang','ความสามารถด้านภาษา',5]];
const TASK_TEMPLATES = ['แก้ไข Resume','เตรียม Transcript','ทำ Portfolio','อ่านข้อสอบ Aptitude Test','ฝึกภาษาอังกฤษ','เตรียม Technical Interview','ศึกษาข้อมูลบริษัท','ส่งอีเมล Follow-up'];
const EVENT_TYPES = { exam: ['วันสอบ','violet'], interview: ['สัมภาษณ์','orange'], followup: ['Follow-up','teal'], deadline: ['หมดเขต','red'], offer_reply: ['ตอบรับ Offer','green'], start: ['เริ่มงาน','green'], task: ['งานที่ต้องทำ','blue'], custom: ['นัดหมาย','grey'] };

/* Job record fields: [key, label, type, section, options] */
const JOB_SECTIONS = [['gen','ข้อมูลทั่วไป'],['app','การสมัครและวันที่'],['qual','คุณสมบัติ'],['docs','เอกสาร'],['proc','สอบ/สัมภาษณ์ & ลิงก์'],['fit','Job Fit'],['log','Follow-up & ประวัติ']];
const JOB_FIELDS = [
  ['company','บริษัท (Company) *','company','gen'],
  ['position','ชื่อตำแหน่ง (Position) *','text','gen'],
  ['industry','ประเภทธุรกิจ (Industry)','text','gen'],
  ['orgType','ประเภทองค์กร','select','gen',ORG_TYPES],
  ['employmentType','ประเภทการจ้างงาน','select','gen',EMP_TYPES],
  ['careerCategory','กลุ่มอาชีพ (ใช้ใน Analytics)','catselect','gen'],
  ['level','ระดับตำแหน่ง','select','gen',LEVELS],
  ['newGrad','รับเด็กจบใหม่หรือไม่ (ตามประกาศ)','select','gen',NEWGRAD_OK],
  ['location','สถานที่ทำงาน (จังหวัด)','text','gen'],
  ['country','ประเทศ','text','gen'],
  ['workMode','รูปแบบการทำงาน','select','gen',WORK_MODES],
  ['salaryPosted','เงินเดือนที่ประกาศ','text','gen'],
  ['salaryExpected','เงินเดือนที่คาดหวัง (บาท)','number','gen'],
  ['benefits','สวัสดิการ','textarea','gen'],
  ['fitForMe','เหมาะกับฉันหรือไม่','select','gen',FIT_ME],
  ['fitReason','เหตุผลที่เหมาะสม/ไม่เหมาะสม','textarea','gen'],
  ['source','แหล่งที่พบประกาศ','text','gen'],
  ['verifiedDate','วันที่ตรวจสอบประกาศล่าสุด','date','gen'],
  ['status','สถานะการสมัคร','status','app'],
  ['dateFound','วันที่พบประกาศ','date','app'],
  ['dateRecorded','วันที่บันทึก','date','app'],
  ['dateOpen','วันเปิดรับสมัคร','date','app'],
  ['deadline','วันหมดเขตสมัคร (Deadline)','date','app'],
  ['dateApplied','วันที่สมัคร','date','app'],
  ['dateContacted','วันที่ได้รับการติดต่อ','date','app'],
  ['dateExamScheduled','วันที่นัดสอบ (วันที่ได้รับนัด)','date','app'],
  ['dateExam','วันที่สอบ','date','app'],
  ['dateInterviewScheduled','วันที่นัดสัมภาษณ์ (วันที่ได้รับนัด)','date','app'],
  ['dateInterview','วันที่สัมภาษณ์','date','app'],
  ['dateOffer','วันที่ได้รับ Offer','date','app'],
  ['offerResponseDeadline','วันที่ต้องตอบรับ Offer','date','app'],
  ['dateStart','วันเริ่มงาน','date','app'],
  ['followUpDate','วันที่ต้อง Follow-up','date','app'],
  ['lastFollowUpDate','วันที่ Follow-up ล่าสุด','date','app'],
  ['result','ผลการสมัคร','text','app'],
  ['reqDegree','วุฒิการศึกษาที่ต้องการ','text','qual'],
  ['reqMajor','สาขาที่รับสมัคร','text','qual'],
  ['reqGpa','GPA ขั้นต่ำ','text','qual'],
  ['reqAge','อายุ','text','qual'],
  ['reqExperience','ประสบการณ์ทำงาน','text','qual'],
  ['reqInternship','ประสบการณ์ฝึกงาน','text','qual'],
  ['reqEnglish','ภาษาอังกฤษ','text','qual'],
  ['reqToeic','TOEIC ขั้นต่ำ','text','qual'],
  ['reqChinese','ภาษาจีน / HSK','text','qual'],
  ['reqJapanese','ภาษาญี่ปุ่น / JLPT','text','qual'],
  ['reqProgramming','ทักษะด้านโปรแกรม','text','qual'],
  ['reqTechnical','Technical Skills','textarea','qual'],
  ['reqSoft','Soft Skills','textarea','qual'],
  ['reqLicense','ใบอนุญาต/ใบรับรอง (เช่น กว.)','text','qual'],
  ['reqSpecial','เงื่อนไขพิเศษ','textarea','qual'],
  ['qualHave','คุณสมบัติที่ฉันมีแล้ว','textarea','qual'],
  ['qualMissing','คุณสมบัติที่ยังขาด','textarea','qual'],
  ['toLearn','สิ่งที่ต้องเรียนเพิ่มเติม','textarea','qual'],
  ['docsOther','เอกสารอื่น ๆ (ระบุ)','text','docs'],
  ['applyMethod','วิธีสมัคร','text','proc'],
  ['applyChannel','ช่องทางสมัคร','text','proc'],
  ['website','Website','url','proc'],
  ['email','Email','text','proc'],
  ['contactPerson','ผู้ติดต่อ','text','proc'],
  ['phone','เบอร์โทรศัพท์','text','proc'],
  ['facebookGroup','กลุ่ม Facebook','url','proc'],
  ['postingUrl','Link ประกาศรับสมัคร (แหล่งอ้างอิง)','url','proc'],
  ['applyUrl','Link สมัครงาน','url','proc'],
  ['companyUrl','Link รายละเอียดบริษัท','url','proc'],
  ['examFormat','รูปแบบข้อสอบ','textarea','proc'],
  ['examTopics','หัวข้อที่ต้องอ่าน','textarea','proc'],
  ['interviewPrep','สิ่งที่ต้องเตรียมสัมภาษณ์','textarea','proc'],
  ['expectedQuestions','คำถามที่คาดว่าจะเจอ','textarea','proc'],
  ['actualQuestions','คำถามที่ถูกถามจริง','textarea','proc'],
  ['improvements','สิ่งที่ต้องปรับปรุง','textarea','proc'],
  ['notes','หมายเหตุเพิ่มเติม','textarea','proc'],
  ['fitStrengths','จุดแข็ง','textarea','fit'],
  ['fitWeaknesses','จุดอ่อน','textarea','fit'],
  ['fitDevelop','สิ่งที่ต้องพัฒนา','textarea','fit'],
  ['selectionChance','โอกาสผ่านการคัดเลือก (ประเมินเอง)','select','fit',CHANCE],
  ['selectionBasis','หลักฐาน/เหตุผลของการประเมินโอกาส','textarea','fit']
];
const URL_FIELDS = JOB_FIELDS.filter(f => f[2] === 'url').map(f => f[0]);
const DATE_FIELDS = JOB_FIELDS.filter(f => f[2] === 'date').map(f => f[0]);

/* ---------- utils ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
function esc(v) { return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function uid(p) { return p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function nowISO() { return new Date().toISOString(); }
function pad(n) { return String(n).padStart(2, '0'); }
function isoDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function todayISO() { return isoDate(new Date()); }
function parseD(s) {
  if (!s || typeof s !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim()); if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return (d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3]) ? d : null;
}
function todayD() { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); }
/* days from today to date (local calendar days); null if no/invalid date — never guessed */
function daysUntil(s) { const d = parseD(s); if (!d) return null; return Math.round((d - todayD()) / 86400000); }
const TH_M = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
function fmtD(s) { const d = parseD(s); return d ? `${d.getDate()} ${TH_M[d.getMonth()]} ${d.getFullYear()}` : '—'; }
function fmtDT(iso) { if (!iso) return '—'; const d = new Date(iso); if (isNaN(d)) return '—'; return `${d.getDate()} ${TH_M[d.getMonth()]} ${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; }
function fmtBytes(b) { if (b == null || isNaN(b)) return '—'; if (b < 1024) return b + ' B'; if (b < 1048576) return (b / 1024).toFixed(1) + ' KB'; return (b / 1048576).toFixed(2) + ' MB'; }
function safeUrl(u) { return typeof u === 'string' && /^https:\/\/[^\s"'<>]+$/i.test(u.trim()) ? u.trim() : ''; }
function linkOrText(u, label) { const s = safeUrl(u); if (s) return `<a href="${esc(s)}" target="_blank" rel="noopener noreferrer">${esc(label || s)}</a>`; return u ? `<span class="faint">${esc(u)}</span>` : '<span class="faint">ยังไม่มีข้อมูล</span>'; }
function hashStr(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return ('00000000' + (h >>> 0).toString(16)).slice(-8); }
function norm(s) { return String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim(); }
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function deadlineInfo(job) {
  const d = daysUntil(job.deadline);
  if (d === null) return { d: null, bucket: 'none', color: 'grey', label: 'ไม่ระบุ' };
  if (d < 0) return { d, bucket: 'expired', color: 'grey', label: `หมดเขตแล้ว ${-d} วัน` };
  if (d === 0) return { d, bucket: 'today', color: 'red', label: 'หมดเขตวันนี้' };
  if (d <= 3) return { d, bucket: 'd1_3', color: 'red', label: `เหลือ ${d} วัน` };
  if (d <= 7) return { d, bucket: 'd4_7', color: 'orange', label: `เหลือ ${d} วัน` };
  if (d <= 14) return { d, bucket: 'd8_14', color: 'yellow', label: `เหลือ ${d} วัน` };
  return { d, bucket: 'd15', color: 'green', label: `เหลือ ${d} วัน` };
}
function statusPill(id) { const s = STATUS[id] || STATUS.wishlist; return `<span class="pill ${s.color}">${esc(s.th)}</span>`; }
function maxRank(job) {
  let r = STATUS[job.status]?.rank ?? 0;
  (job.statusHistory || []).forEach(h => { const k = STATUS[h.status]?.rank; if (k != null && k > r) r = k; });
  return r;
}
function isApplied(j) { return !!parseD(j.dateApplied) || maxRank(j) >= 2; }
function reachedInterview(j) { return maxRank(j) >= 4 || !!parseD(j.dateInterview); }
function reachedOffer(j) { return maxRank(j) >= 5 || !!parseD(j.dateOffer); }
function fitTotal(j) {
  const f = j.fit || {}; let any = false, t = 0;
  FIT_CRITERIA.forEach(([k, , max]) => { const v = Number(f[k]); if (f[k] !== '' && f[k] != null && !isNaN(v)) { any = true; t += Math.max(0, Math.min(max, v)); } });
  return any ? Math.round(t) : null;
}
function fitRecommendation(total) {
  if (total == null) return ['ยังไม่ประเมิน', 'grey'];
  if (total >= 75) return ['ควรสมัคร', 'green'];
  if (total >= 60) return ['สมัครได้ แต่ควรเตรียมจุดที่ขาด', 'yellow'];
  if (total >= 45) return ['พิจารณาอีกครั้ง', 'orange'];
  return ['ไม่แนะนำ ยกเว้นมีเหตุผลเฉพาะ', 'red'];
}
function catLabel(id) { const c = CAREER_CATS.find(c => c.id === id); return c ? c.th : (id || 'ไม่ระบุ'); }

/* ---------- state factory, seeds, migration ---------- */
function defaultProfile() {
  return {
    name: '', degree: 'Bachelor of Engineering', major: 'Industrial Engineering', university: 'Kasetsart University',
    status: 'บัณฑิตจบใหม่ (New Graduate)', graduation: '2027', gpa: '3.15',
    experience: 'Industrial Engineering Cooperative Education', experienceYears: '0', age: '', gender: '', english: 'ระดับพื้นฐาน กำลังพัฒนา', toeicTarget: '850+', toeicScore: '',
    chinese: 'อยู่ระหว่างการวางแผนเรียน', japanese: 'สนใจศึกษาเพิ่มเติม', email: '', phone: '', linkedin: '', preferredLocations: 'ภาคใต้, EEC, กรุงเทพฯ และพื้นที่ที่มีโอกาสเติบโต', expectedSalary: '',
    skills: ['Microsoft Excel','Power BI','Minitab','Arena Simulation','Process Improvement','Work Study','Time Study','Line Balancing','OEE','Lean Manufacturing','Quality Improvement','Data Analysis','Production Planning'],
    goals: ['ต้องการรายได้และโอกาสเติบโตที่ดี','สนใจงานวิเคราะห์ งานข้อมูล และงานที่ใช้คอมพิวเตอร์','เปิดรับบริษัทไทยและต่างชาติ','สนใจบริษัทจีนและญี่ปุ่น','ต้องการทำงานในองค์กรขนาดใหญ่','ต้องการพัฒนาภาษาอังกฤษเพื่อใช้ทำงานและประชุม','สนใจงานในภาคใต้และพื้นที่อื่นที่มีโอกาสเติบโต'],
    notes: '', updatedAt: nowISO()
  };
}
function seedCollections() {
  const t = nowISO();
  return {
    careers: SEED_CAREERS.map(([cat, title, th, desc, skills, ieFit], i) => ({ id: 'car_seed_' + (i + 1), cat, title, th, desc, skills, ieFit, govElig: cat === 'gov' ? 'unverified' : '', govSource: '', govChecked: '', keywords: '', notes: '', builtin: true, createdAt: t, updatedAt: t })),
    keywords: SEED_KEYWORDS.flatMap(([group, cat, list], gi) => list.map((text, i) => ({ id: `kw_seed_${gi + 1}_${i + 1}`, group, cat, text, lang: /[฀-๿]/.test(text) ? 'TH' : 'EN', builtin: true, createdAt: t, updatedAt: t }))),
    channels: SEED_CHANNELS.map(([name, url, group, jobTypes, companyTypes, keywords, how, note], i) => ({ id: 'ch_seed_' + (i + 1), name, url, group, jobTypes, companyTypes, keywords, how, note, urlChecked: '', builtin: true, createdAt: t, updatedAt: t })),
    companies: SEED_COMPANIES.map(([name, origin, type, industry, province, roles, note], i) => ({ id: 'co_seed_' + (i + 1), name, origin, type, industry, province, businessType: '', roles, careerUrl: '', linkedin: '', facebook: '', note, builtin: true, createdAt: t, updatedAt: t }))
  };
}
function freshState() {
  const t = nowISO();
  return {
    meta: { app: APP_NAME, appId: APP_ID, schemaVersion: SCHEMA_VERSION, seedVersion: SEED_VERSION, createdAt: t, lastModified: t, lastSaved: null, lastBackupAt: null, rev: 0, jobSeq: 0 },
    jobs: [], tasks: [], events: [], ...seedCollections(),
    profile: defaultProfile(),
    settings: { backupReminderDays: 7, warnOnExit: true, deadlineSoonDays: 7, theme: 'system' },
    customCategories: { industries: [], tags: [] },
    backupHistory: []
  };
}
const COLLECTIONS = ['jobs','tasks','events','careers','keywords','channels','companies','backupHistory'];
/* Migration: accepts older/partial data; fills missing collections & fields, keeps unknown fields. */
function migrate(data) {
  const base = freshState();
  const d = (data && typeof data === 'object') ? clone(data) : {};
  const v = Number(d.meta?.schemaVersion ?? d.schemaVersion ?? 0);
  // v0 → v1: (pre-release / hand-made files) jobs may be under "applications"
  if (v < 1 && Array.isArray(d.applications) && !Array.isArray(d.jobs)) d.jobs = d.applications;
  const out = { ...d };
  out.meta = { ...base.meta, ...(d.meta || {}), schemaVersion: SCHEMA_VERSION, app: APP_NAME, appId: APP_ID };
  COLLECTIONS.forEach(c => { out[c] = Array.isArray(d[c]) ? d[c].filter(r => r && typeof r === 'object') : base[c]; });
  out.profile = { ...base.profile, ...(d.profile || {}) };
  if (!Array.isArray(out.profile.skills)) out.profile.skills = base.profile.skills;
  if (!Array.isArray(out.profile.goals)) out.profile.goals = base.profile.goals;
  out.settings = { ...base.settings, ...(d.settings || {}) };
  out.customCategories = { ...base.customCategories, ...(d.customCategories || {}) };
  COLLECTIONS.forEach(c => out[c].forEach(r => { if (!r.id) r.id = uid(c.slice(0, 3)); if (!r.createdAt) r.createdAt = nowISO(); if (!r.updatedAt) r.updatedAt = r.createdAt; }));
  out.jobs.forEach(j => {
    if (!STATUS[j.status]) j.status = 'wishlist';
    if (!j.docs || typeof j.docs !== 'object') j.docs = {};
    if (!j.fit || typeof j.fit !== 'object') j.fit = {};
    if (!Array.isArray(j.followUps)) j.followUps = [];
    if (!Array.isArray(j.statusHistory)) j.statusHistory = [{ status: j.status, at: j.createdAt }];
  });
  let seq = out.meta.jobSeq || 0;
  out.jobs.forEach(j => { const m = /JOB-(\d+)/.exec(j.jobCode || ''); if (m) seq = Math.max(seq, +m[1]); });
  out.jobs.forEach(j => { if (!j.jobCode) { seq++; j.jobCode = 'JOB-' + String(seq).padStart(4, '0'); } });
  out.meta.jobSeq = seq;
  // seed v2: add the "New Graduate / จบใหม่" keyword group to existing data (other user data untouched)
  const sv = Number((d.meta && d.meta.seedVersion) || 1);
  if (d.meta && sv < 2) {
    const have = new Set(out.keywords.map(k => k.id)); const t = nowISO();
    seedCollections().keywords.filter(k => k.group === 'New Graduate / จบใหม่' && !have.has(k.id)).forEach(k => out.keywords.push({ ...k, createdAt: t, updatedAt: t }));
    if (out.profile.status === 'นักศึกษาปีสุดท้าย / รอจบการศึกษา') { out.profile.status = 'บัณฑิตจบใหม่ (New Graduate)'; out.profile.updatedAt = t; }
  }
  out.meta.seedVersion = Math.max(sv, SEED_VERSION);
  return out;
}

/* ---------- environment ---------- */
const ENV = (() => {
  try { if (window.claude && typeof window.claude.use === 'function') return 'artifact'; } catch (e) {}
  if (location.protocol === 'file:') return 'file';
  if (document.querySelector('link[rel="manifest"]')) { try { if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return 'pwa_installed'; } catch (e) {} return 'pwa'; }
  return 'web';
})();
const ENV_LABEL = { artifact: 'Claude Artifact', file: 'Standalone HTML (file://)', web: 'Standalone HTML (เว็บ/เซิร์ฟเวอร์)', pwa: 'Web App (PWA) ในเบราว์เซอร์', pwa_installed: 'Web App (ติดตั้งบนหน้าจอหลัก)' };
let downloadsCap = null;
if (ENV === 'artifact') {
  try { window.claude.use('downloads').then(d => { downloadsCap = d; }).catch(() => { downloadsCap = null; }); } catch (e) {}
}

/* ---------- storage layer (IndexedDB primary, localStorage fallback, memory last) ---------- */
const Store = {
  kind: 'none', db: null, error: '',
  async init() {
    if (await this.tryIDB()) return this.kind;
    if (this.tryLS()) return this.kind;
    this.kind = 'memory'; return this.kind;
  },
  tryIDB() {
    return new Promise(res => {
      let done = false; const fin = v => { if (!done) { done = true; res(v); } };
      setTimeout(() => { this.error = this.error || 'IndexedDB ไม่ตอบสนองภายใน 4 วินาที'; fin(false); }, 4000);
      try {
        if (!window.indexedDB) { this.error = 'เบราว์เซอร์นี้ไม่มี IndexedDB'; fin(false); return; }
        const rq = indexedDB.open('mccc_db', 1);
        rq.onupgradeneeded = () => { const d = rq.result; if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); };
        rq.onsuccess = async () => {
          this.db = rq.result;
          try { await this.idbPut('__probe', Date.now()); const p = await this.idbGet('__probe'); if (p == null) throw new Error('probe read failed'); this.kind = 'indexeddb'; fin(true); }
          catch (e) { this.error = 'IndexedDB เขียน/อ่านไม่สำเร็จ: ' + (e && e.message || e); fin(false); }
        };
        rq.onerror = () => { this.error = 'เปิด IndexedDB ไม่ได้: ' + (rq.error && rq.error.message || rq.error); fin(false); };
        rq.onblocked = () => { this.error = 'IndexedDB ถูกบล็อก'; fin(false); };
      } catch (e) { this.error = 'IndexedDB ใช้ไม่ได้: ' + (e && e.message || e); fin(false); }
    });
  },
  idbPut(k, v) { return new Promise((res, rej) => { try { const tx = this.db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => res(true); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error || new Error('transaction aborted')); } catch (e) { rej(e); } }); },
  idbGet(k) { return new Promise((res, rej) => { try { const tx = this.db.transaction('kv', 'readonly'); const rq = tx.objectStore('kv').get(k); rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); } catch (e) { rej(e); } }); },
  tryLS() { try { localStorage.setItem('mccc_probe', '1'); const ok = localStorage.getItem('mccc_probe') === '1'; localStorage.removeItem('mccc_probe'); if (ok) { this.kind = 'localstorage'; return true; } } catch (e) { this.error += (this.error ? ' / ' : '') + 'localStorage ใช้ไม่ได้'; } return false; },
  async load() {
    if (this.kind === 'indexeddb') { const s = await this.idbGet('state'); return s ? JSON.parse(s) : null; }
    if (this.kind === 'localstorage') { const s = localStorage.getItem('mccc_state'); return s ? JSON.parse(s) : null; }
    return null;
  },
  /* returns true only after the written value has been read back and matches */
  async save(st) {
    const json = JSON.stringify(st);
    if (this.kind === 'indexeddb') { await this.idbPut('state', json); const back = await this.idbGet('state'); return back === json; }
    if (this.kind === 'localstorage') { localStorage.setItem('mccc_state', json); return localStorage.getItem('mccc_state') === json; }
    return false;
  },
  async getSnapshots() {
    try {
      if (this.kind === 'indexeddb') { const s = await this.idbGet('snapshots'); return s ? JSON.parse(s) : []; }
      if (this.kind === 'localstorage') { const s = localStorage.getItem('mccc_snapshots'); return s ? JSON.parse(s) : []; }
    } catch (e) {}
    return memSnapshots;
  },
  async putSnapshots(list) {
    const json = JSON.stringify(list);
    if (this.kind === 'indexeddb') { await this.idbPut('snapshots', json); return true; }
    if (this.kind === 'localstorage') { try { localStorage.setItem('mccc_snapshots', json); return true; } catch (e) { memSnapshots = list; return false; } }
    memSnapshots = list; return false;
  }
};
let memSnapshots = [];
const Prefs = {
  get(k, d) { try { const v = localStorage.getItem('mccc_pref_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('mccc_pref_' + k, JSON.stringify(v)); } catch (e) {} }
};

/* ---------- save pipeline with honest status ---------- */
let state = null;
let saveState = { s: 'idle', at: null, msg: '' };
let saveTimer = null, saving = false, saveAgain = false;
function setSave(s, msg) { saveState = { s, at: s === 'saved' ? new Date() : saveState.at, msg: msg || '' }; paintSave(); }
function paintSave() {
  const el = $('#savePill'); if (!el) return;
  const map = { idle: 'ยังไม่มีการเปลี่ยนแปลง', saving: 'Saving…', saved: 'Saved', failed: 'Save Failed', unavailable: 'Storage Unavailable' };
  el.dataset.s = saveState.s;
  const time = saveState.s === 'saved' && saveState.at ? ' ' + pad(saveState.at.getHours()) + ':' + pad(saveState.at.getMinutes()) + ':' + pad(saveState.at.getSeconds()) : '';
  el.querySelector('.txt').textContent = map[saveState.s] + time;
  el.title = saveState.msg || ('ที่เก็บข้อมูล: ' + storageLabel());
}
function storageLabel() { return { indexeddb: 'IndexedDB (เบราว์เซอร์นี้)', localstorage: 'LocalStorage (สำรอง, จำกัด ~5MB)', memory: 'หน่วยความจำชั่วคราว (หายเมื่อปิดหน้า)', none: 'ยังไม่เริ่ม' }[Store.kind]; }
function scheduleSave() {
  if (Store.kind === 'memory') { setSave('unavailable', 'ไม่มีที่เก็บถาวรในเบราว์เซอร์นี้ ข้อมูลจะหายเมื่อปิดหน้า กรุณา Export JSON'); return; }
  setSave('saving'); clearTimeout(saveTimer); saveTimer = setTimeout(doSave, 250);
}
async function doSave() {
  if (saving) { saveAgain = true; return; }
  saving = true;
  const prevSaved = state.meta.lastSaved;
  try {
    state.meta.lastSaved = nowISO();
    const ok = await Store.save(state);
    if (ok) setSave('saved'); else { state.meta.lastSaved = prevSaved; setSave('failed', 'อ่านข้อมูลกลับมาตรวจแล้วไม่ตรงกับที่บันทึก'); }
  } catch (e) {
    state.meta.lastSaved = prevSaved;
    setSave('failed', 'บันทึกไม่สำเร็จ: ' + (e && e.message || e) + ' — กรุณา Export JSON ทันที');
    toast('บันทึกไม่สำเร็จ: ' + (e && e.name === 'QuotaExceededError' ? 'พื้นที่เก็บข้อมูลเต็ม' : (e && e.message || e)) + ' กรุณา Export JSON', true);
  } finally {
    saving = false;
    if (saveAgain) { saveAgain = false; doSave(); }
    if (typeof onAfterSave === 'function') onAfterSave();
  }
}
function commit(msg, opts = {}) {
  state.meta.lastModified = nowISO();
  state.meta.rev = (state.meta.rev || 0) + 1;
  scheduleSave();
  if (msg) toast(msg);
  if (!opts.noRender) render();
}
function unsavedToBackup() { return !!state && (!state.meta.lastBackupAt || state.meta.lastModified > state.meta.lastBackupAt) && userRecordCount() > 0; }
function userRecordCount() { return state.jobs.length + state.tasks.length + state.events.length + state.companies.filter(c => !c.builtin).length + state.careers.filter(c => !c.builtin).length + state.keywords.filter(c => !c.builtin).length + state.channels.filter(c => !c.builtin).length; }
function totalRecords(st = state) { return ['jobs','tasks','events','careers','keywords','channels','companies'].reduce((a, c) => a + (st[c] || []).length, 0); }
