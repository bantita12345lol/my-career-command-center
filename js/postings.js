/* ========== Posting packs: real postings transcribed from screenshots the user sent ==========
   Rules: text copied from the posting only. No URL is filled in unless the posting itself shows it
   (company websites shown in the posting are kept; posting/apply links were not visible → left blank).
   A pack is added once per data set (state.meta.packs), never overwrites an existing job,
   and skips a posting whose company + position already exists. */
const SRC_SHOT = 'ภาพหน้าจอที่ส่งมา 28 พ.ย. 2026';
// req shorthand: [type, kind('m'|'p'), text, extra]
const R = (type, kind, text, extra = {}) => ({ type, kind: kind === 'p' ? 'plus' : 'must', text, ...extra });
const OFFICE = ['ms office', 'microsoft office', 'microsoft 365', 'office 365'];
const POSTING_PACKS = [{
  id: 'postings-2026-11-28',
  jobs: [
    { slug: 'nxp-process-eng', company: 'NXP Semiconductors', position: 'Process Engineer', industry: 'Semiconductor', location: 'กรุงเทพฯ', employmentType: 'Full-time', level: 'Experienced (มีประสบการณ์)', newGrad: 'ต้องมีประสบการณ์', source: 'เว็บรับสมัครของบริษัท (Job ID R-10063005, Posted 30+ Days Ago) · ' + SRC_SHOT, reqs: [
      R('degree', 'm', "Bachelor's or Master's Degree in Engineering (Electronics, Industrial, Chemical, Mechanical or related)", { kw: ['industrial', 'engineering'] }),
      R('exp', 'm', '3–5 years of process engineering experience with backgrind / DBG (Semiconductor Wafer Saw / Dicing)', { min: 3, domain: 'Semiconductor backgrind / wafer saw' }),
      R('soft', 'm', 'Strong data analysis and problem-solving skills', { kw: ['data analysis'] }),
      R('skill', 'p', 'Familiarity with SPC and process validation', { kw: ['spc', 'statistical process control', 'process validation'] }),
      R('english', 'm', 'Good command of English', { level: 'good' }),
      R('skill', 'p', 'Lean / Six Sigma / continuous improvement methodologies', { kw: ['lean', 'six sigma', 'continuous improvement'] })] },
    { slug: 'unilever-process-eng', company: 'Unilever', position: 'Process Engineer', industry: 'Consumer goods (Supply Chain)', location: 'กรุงเทพฯ', employmentType: 'Full-time', level: 'Experienced (มีประสบการณ์)', newGrad: 'ต้องมีประสบการณ์', dateOpen: '2026-11-25', deadline: '2026-12-10', source: 'เว็บรับสมัครของบริษัท (Job ID R-1190416) · ' + SRC_SHOT, reqs: [
      R('degree', 'm', 'University degree in Chemical, Pharmaceutical, Industrial, Electrical Engineering', { kw: ['industrial'] }),
      R('exp', 'm', 'More than 3 years of experience in engineering, manufacturing engineering and process engineering', { min: 3 }),
      R('skill', 'm', 'Process improvement and production efficiency improvement', { kw: ['process improvement'] }),
      R('skill', 'm', 'HAZOPs and Safety Approval Systems', { kw: ['hazop'] }),
      R('skill', 'm', 'Project Management experience', { kw: ['project management'] }),
      R('skill', 'm', 'Understanding of Unilever core design', { kw: ['unilever core design'] }),
      R('skill', 'm', 'Process control hardware and software', { kw: ['process control', 'plc', 'scada'] }),
      R('skill', 'm', 'GMPs, Hygiene design, Compliance and Regulatory (essential)', { kw: ['gmp', 'hygiene'] }),
      R('soft', 'm', 'Excellent communication skills', { kw: ['communication'] }),
      R('skill', 'm', 'Power BI and MS Office', { kw: ['power bi'] })] },
    { slug: 'michelin-process-eng', company: 'Michelin Asia Pacific (Thailand)', position: 'Process Engineer (Quality Team)', industry: 'Tire manufacturing', location: 'ชลบุรี (แหลมฉบัง, TTM)', workMode: 'On-site', level: 'Entry Level / Junior (0–2 ปี)', newGrad: 'ประกาศไม่ระบุ', source: 'เว็บรับสมัครของบริษัท (Job ID R-2026039011, Posted 5 Days Ago) · ' + SRC_SHOT, reqs: [
      R('degree', 'm', "Bachelor's degree in Chemical, Mechanical, Materials, Production, Industrial Engineering or related", { kw: ['industrial'] }),
      R('exp', 'm', 'Experience in quality engineering, manufacturing, process engineering, or industrial operations (ไม่ระบุจำนวนปี)', { domain: 'quality / manufacturing / process engineering' }),
      R('soft', 'm', 'Strong analytical and problem-solving skills', { kw: ['data analysis'] }),
      R('skill', 'm', 'Knowledge of manufacturing quality systems and continuous improvement', { kw: ['quality improvement', 'continuous improvement', 'process improvement'] }),
      R('soft', 'm', 'Good communication and teamwork skills', { kw: ['communication', 'teamwork'] }),
      R('english', 'm', 'Business proficiency in Thai and English', { level: 'business' }),
      R('exp', 'p', 'Experience in manufacturing or industrial production environments', { domain: 'manufacturing' }),
      R('skill', 'p', 'Root cause analysis, quality tools, or Lean Manufacturing', { kw: ['root cause', 'lean', 'quality tools', 'quality improvement'] }),
      R('skill', 'p', 'Experience supporting shopfloor quality improvement', { kw: ['quality improvement'] })] },
    { slug: 'celestica-mfg-process-eng', company: 'Celestica International LP', position: 'Engineer, Manufacturing Process', industry: 'Electronics manufacturing services', location: 'ชลบุรี (แหลมฉบัง)', employmentType: 'Full-time', level: 'Entry Level / Junior (0–2 ปี)', newGrad: 'ต้องมีประสบการณ์', dateOpen: '2026-11-26', source: 'เว็บรับสมัครของบริษัท (Req ID 136305, Job Level 07) · ' + SRC_SHOT, reqs: [
      R('degree', 'm', 'Bachelor degree or consolidated equivalent work experience', { kw: ['bachelor', 'engineering'] }),
      R('exp', 'm', 'Typical experience: 1 to 3 years', { min: 1 }),
      R('skill', 'm', 'DOE and statistical methods (จากหน้าที่งาน)', { kw: ['design of experiment', 'doe ', 'minitab'] }),
      R('skill', 'm', 'Developing application software and tooling (จากหน้าที่งาน)', { kw: ['software development', 'programming', 'python', 'vba'] })] },
    { slug: 'denso-total-ie-staff', company: 'กลุ่มบริษัทเด็นโซ่ประเทศไทย (Siam Kyosan Denso)', position: 'Total Industrial Engineering Staff', industry: 'Automotive parts', location: 'ชลบุรี (นิคมอุตสาหกรรมอมตะนคร)', employmentType: 'Full-time', level: 'New Graduate / Fresh Graduate', newGrad: 'รับ New Graduate / จบใหม่', salaryPosted: 'สามารถเจรจาต่อรองได้', phone: '038-210-100 ต่อ 2512, 2520', source: 'Jobtopgun (โพสต์ 4 วันที่แล้ว) · ' + SRC_SHOT, reqs: [
      R('degree', 'm', "Bachelor's degree in any field of Engineering", { kw: ['engineering'] }),
      R('gpa', 'm', 'GPA more than 2.80', { min: 2.8 }),
      R('age', 'm', 'Age 21–25 years', { min: 21, max: 25 }),
      R('exp', 'm', '0–2 years experience in IE / Production system field (New graduates are welcome)', { newGradOk: true }),
      R('skill', 'm', 'Microsoft 365', { kw: OFFICE }),
      R('soft', 'm', 'Critical thinking and logical thinking', { kw: ['critical thinking', 'logical thinking'] }),
      R('soft', 'm', 'Communication and presentation skills', { kw: ['communication', 'presentation'] }),
      R('soft', 'm', 'Able to work under pressure', { kw: ['work under pressure'] }),
      R('toeic', 'm', 'Minimum TOEIC score 450', { min: 450 })] },
    { slug: 'kyb-qa-supplier', company: 'KYB (Thailand) Co., Ltd.', position: 'QA Engineer (Supplier development)', industry: 'Automotive parts', location: 'ชลบุรี (อมตะซิตี้)', employmentType: 'Full-time', level: 'New Graduate / Fresh Graduate', newGrad: 'รับ New Graduate / จบใหม่', dateOpen: '2026-11-27', phone: '038-469-999', notes: 'รับสมัครเฉพาะใบสมัครภาษาอังกฤษ · รับ 1 อัตรา', source: 'JobThai · ' + SRC_SHOT, reqs: [
      R('degree', 'm', "Bachelor's degree in Mechanical Engineering, Industrial Engineering or related fields", { kw: ['industrial'] }),
      R('exp', 'm', '0–5 years in automotive manufacturing (New graduates are welcome)', { newGradOk: true }),
      R('skill', 'm', 'MS Office (Word, Excel, PowerPoint)', { kw: OFFICE }),
      R('skill', 'p', 'Power BI and Power Automate', { kw: ['power bi'] }),
      R('skill', 'm', 'Using AI tools', { kw: ['ai tools', 'chatgpt', 'generative ai'] }),
      R('soft', 'm', 'Good interpersonal and negotiation skills', { kw: ['negotiation', 'interpersonal'] }),
      R('other', 'm', 'รับเฉพาะใบสมัครภาษาอังกฤษ (English applications only)')] },
    { slug: 'kyb-process-eng', company: 'KYB (Thailand) Co., Ltd.', position: 'Process Engineer', industry: 'Automotive parts', location: 'ชลบุรี (อมตะซิตี้)', employmentType: 'Full-time', level: 'New Graduate / Fresh Graduate', newGrad: 'รับ New Graduate / จบใหม่', dateOpen: '2026-11-27', phone: '038-469-999', notes: 'รับสมัครเฉพาะใบสมัครภาษาอังกฤษ', source: 'JobThai · ' + SRC_SHOT, reqs: [
      R('degree', 'm', 'ปริญญาตรี วิศวกรรมอุตสาหการ, ยานยนต์, เครื่องกล, ไฟฟ้า หรือสาขาที่เกี่ยวข้อง', { kw: ['industrial', 'อุตสาหการ'] }),
      R('exp', 'm', 'ประสบการณ์ 0–2 ปี (ยินดีรับนักศึกษาจบใหม่)', { newGradOk: true }),
      R('skill', 'm', 'MS Office', { kw: OFFICE }),
      R('skill', 'm', 'AutoCAD', { kw: ['autocad'] }),
      R('skill', 'm', 'SolidWorks', { kw: ['solidwork'] }),
      R('skill', 'p', 'PLC (Omron / Mitsubishi / Keyence)', { kw: ['plc'] }),
      R('skill', 'p', 'Teaching Robot', { kw: ['robot'] }),
      R('soft', 'm', 'มีมนุษยสัมพันธ์ดี ประสานงานได้', { kw: ['coordination', 'ประสานงาน', 'interpersonal'] }),
      R('other', 'm', 'สามารถทำ OT วันหยุดได้'),
      R('other', 'm', 'รับเฉพาะใบสมัครภาษาอังกฤษ (English applications only)')] },
    { slug: 'caterpillar-mfg-eng', company: 'Caterpillar', position: 'Manufacturing Engineer (TEST)', industry: 'Heavy equipment', location: 'ระยอง', employmentType: 'Full-time', workMode: 'On-site', level: 'Entry Level / Junior (0–2 ปี)', newGrad: 'ประกาศไม่ระบุ', dateOpen: '2026-11-11', deadline: '2026-11-29', notes: 'ชื่อตำแหน่งในประกาศมีคำว่า "(TEST)" ตามที่เห็นในภาพ ควรตรวจกับเว็บบริษัทก่อนสมัคร · Onsite 5 วัน · ไม่มี Visa sponsorship', source: 'เว็บรับสมัครของบริษัท (Job ID R0000393506, Full time Regular) · ' + SRC_SHOT, reqs: [
      R('degree', 'm', 'Degree or equivalent experience desired', { kw: ['engineering', 'bachelor'] }),
      R('skill', 'm', 'Collaborative Automation (basic understanding)', { kw: ['automation', 'cobot'] }),
      R('soft', 'm', 'Decision Making and Critical Thinking (basic understanding)', { kw: ['critical thinking', 'decision making'] }),
      R('skill', 'm', 'Engineering MFG (basic understanding)', { kw: ['production planning', 'manufacturing'] }),
      R('skill', 'm', 'Lean Manufacturing (basic understanding)', { kw: ['lean'] }),
      R('skill', 'm', 'Manufacturing Processes (basic understanding)', { kw: ['manufacturing process', 'production planning'] }),
      R('soft', 'm', 'Problem Solving (basic understanding)', { kw: ['problem solving'] }),
      R('skill', 'm', 'Robotic Process Automation (RPA) (basic understanding)', { kw: ['rpa', 'robotic process automation', 'power automate'] }),
      R('other', 'm', 'Onsite 5 วันต่อสัปดาห์ · ไม่มี Visa sponsorship')] },
    { slug: 'boyd-mfg-eng', company: 'Boyd', position: 'Maunfacturing Engineer', industry: 'Engineered materials / thermal', location: 'ชลบุรี', employmentType: 'Full-time', workMode: 'On-site', level: 'Entry Level / Junior (0–2 ปี)', newGrad: 'ประกาศไม่ระบุ', deadline: '2026-11-30', notes: 'ชื่อตำแหน่งสะกดตามประกาศ ("Maunfacturing") · ประกาศในภาพไม่มีหัวข้อคุณสมบัติ รายการด้านล่างสรุปจากหน้าที่งาน', source: 'เว็บรับสมัครของบริษัท (Job ID R-103486, Posted 30+ Days Ago) · ' + SRC_SHOT, reqs: [
      R('skill', 'm', 'Cost models (จากหน้าที่งาน)', { kw: ['cost model', 'costing', 'cost control'] }),
      R('skill', 'm', '2D / 3D CAD (จากหน้าที่งาน)', { kw: ['autocad', 'solidwork', 'cad '] }),
      R('skill', 'm', 'Equipment selection (จากหน้าที่งาน)', { kw: ['equipment selection'] }),
      R('skill', 'm', 'SAP, SMS (จากหน้าที่งาน)', { kw: ['sap'] }),
      R('skill', 'm', 'BOM & Routing (จากหน้าที่งาน)', { kw: ['bom', 'routing'] }),
      R('skill', 'm', 'ISO 9001 / 14001 / 13485 (จากหน้าที่งาน)', { kw: ['iso 9001', 'iso9001', 'iso 14001', 'iso 13485'] })] },
    { slug: 'ezaki-ie-eng', company: 'EZAKI INDUSTRIAL (THAILAND) CO., LTD.', position: 'IE Engineer', industry: 'Automotive parts', location: 'ชลบุรี (อมตะซิตี้ เฟส 7, พานทอง)', employmentType: 'Full-time', level: 'Experienced (มีประสบการณ์)', newGrad: 'ต้องมีประสบการณ์', salaryPosted: 'ตามตกลง', dateOpen: '2026-11-27', website: 'https://www.ezaki.co.th/', phone: '038-079-212-4', notes: 'บริษัทแจ้งว่าจะไม่พิจารณาใบสมัครที่ไม่มีรูปถ่ายหรือไม่ระบุเงินเดือนที่ต้องการ', source: 'JobThai · ' + SRC_SHOT, reqs: [
      R('gender', 'm', 'เพศชาย', { value: 'ชาย' }),
      R('age', 'm', 'อายุ 25–35 ปี', { min: 25, max: 35 }),
      R('degree', 'm', 'ปริญญาตรี วิศวกรรมเครื่องกล / อุตสาหการ หรือสาขาที่เกี่ยวข้อง', { kw: ['industrial', 'อุตสาหการ'] }),
      R('exp', 'm', 'มีประสบการณ์ Cost Control และ IATF 16949', { domain: 'Cost Control, IATF 16949' }),
      R('skill', 'm', 'Cost Control', { kw: ['cost control'] }),
      R('skill', 'm', 'IATF 16949', { kw: ['iatf'] }),
      R('skill', 'p', 'Automation Jig, CNC, PLC', { kw: ['jig', 'cnc', 'plc'] }),
      R('skill', 'm', 'MS Office', { kw: OFFICE }),
      R('skill', 'm', 'ความรู้ด้านการผลิตและการควบคุมคุณภาพ', { kw: ['production planning', 'quality improvement'] }),
      R('soft', 'm', 'แก้ปัญหาและวิเคราะห์งานวิศวกรรม', { kw: ['data analysis', 'problem solving'] }),
      R('soft', 'm', 'ทำงานได้ทั้งคนเดียวและเป็นทีม', { kw: ['teamwork'] }),
      R('other', 'm', 'เดินทางไปปฏิบัติงานที่บริษัทได้'),
      R('other', 'm', 'แนบรูปถ่ายและระบุเงินเดือนที่ต้องการ')] },
    { slug: 'thainok-rs-process-eng', company: 'Thai NOK Co., Ltd.', position: 'Engineer (RS Process Engineering 1)', industry: 'Automotive parts (seals)', location: 'ชลบุรี (อมตะซิตี้ เฟส 8)', employmentType: 'Full-time', level: 'New Graduate / Fresh Graduate', newGrad: 'รับ New Graduate / จบใหม่', dateOpen: '2026-11-27', phone: '038-456-600 ต่อ 6661, 6748', notes: 'รับสมัครเฉพาะใบสมัครภาษาอังกฤษ', source: 'JobThai · ' + SRC_SHOT, reqs: [
      R('degree', 'm', 'ปริญญาตรี วิศวกรรมอุตสาหการ', { kw: ['industrial', 'อุตสาหการ'] }),
      R('gpa', 'm', 'GPA 2.50 ขึ้นไป', { min: 2.5 }),
      R('exp', 'm', 'ยินดีรับนักศึกษาจบใหม่ หรือมีประสบการณ์ 1 ปีขึ้นไป', { newGradOk: true }),
      R('skill', 'm', 'AutoCAD', { kw: ['autocad'] }),
      R('skill', 'm', 'SolidWorks', { kw: ['solidwork'] }),
      R('skill', 'm', 'MS Excel', { kw: ['excel'] }),
      R('skill', 'm', 'PowerPoint', { kw: ['powerpoint', 'ms office', 'microsoft office'] }),
      R('skill', 'm', 'Process Improvement', { kw: ['process improvement'] }),
      R('skill', 'm', 'Manufacturing skill', { kw: ['production planning', 'manufacturing'] }),
      R('skill', 'm', 'Drawing Jig design', { kw: ['jig'] }),
      R('soft', 'm', 'Positive thinking, Problem solving', { kw: ['problem solving'] }),
      R('soft', 'm', 'Communication & Coordination', { kw: ['communication', 'coordination'] }),
      R('skill', 'm', 'Data analysis', { kw: ['data analysis'] }),
      R('soft', 'm', 'Presentation', { kw: ['presentation'] }),
      R('other', 'm', 'รับเฉพาะใบสมัครภาษาอังกฤษ (English applications only)')] },
    { slug: 'aapico-process-newmodel', company: 'บริษัท อาปิโก ไฮเทค จำกัด (มหาชน) และบริษัทในเครือ (AAPICO Hitech)', position: 'Process / New Model Engineer (Amata Chonburi, Amata Rayong)', industry: 'Automotive parts', location: 'ระยอง (อมตะซิตี้ ระยอง) / ชลบุรี (อมตะนคร)', employmentType: 'Full-time', level: 'Entry Level / Junior (0–2 ปี)', newGrad: 'ประกาศไม่ระบุ', dateOpen: '2026-11-27', website: 'http://www.aapico.com', phone: '088-022-2948', notes: 'รับ 2 อัตรา', source: 'JobThai · ' + SRC_SHOT, reqs: [
      R('degree', 'm', "Bachelor's degree in Production, Industrial, Mechanical Engineering or related", { kw: ['industrial'] }),
      R('skill', 'm', 'PPAP, PFMEA, APQP, IATF16949', { kw: ['ppap', 'pfmea', 'apqp', 'iatf'] }),
      R('exp', 'p', 'Experience in manufacturing (is a plus)', { domain: 'manufacturing' }),
      R('skill', 'm', 'AutoCAD', { kw: ['autocad'] }),
      R('skill', 'm', 'SolidWorks', { kw: ['solidwork'] }),
      R('skill', 'm', 'Work study', { kw: ['work study'] }),
      R('other', 'm', 'Interested in mechanics and machining'),
      R('soft', 'm', 'Good coordination skills', { kw: ['coordination'] }),
      R('english', 'm', 'Able to communicate in English', { level: 'communicate' })] },
    { slug: 'vandapac-product-eng-rd', company: 'Vandapac Co., Ltd.', position: 'Product Engineer (R&D) New Model, Automotive, Thermoforming, Press part', industry: 'Automotive parts (thermoforming / press)', location: 'ชลบุรี (อมตะนคร)', employmentType: 'Full-time', level: 'Experienced (มีประสบการณ์)', newGrad: 'ประกาศไม่ระบุ', dateOpen: '2026-11-27', website: 'http://www.vandapac.com', email: 'vandapac_07@trustmail.jobthai.com', phone: '038-468-008 ต่อ 2590', applyMethod: 'ส่ง Resume พร้อมรูปถ่าย เงินเดือนปัจจุบัน และเงินเดือนที่ต้องการ ทางอีเมล', notes: 'รับสมัครด่วน · 10 อัตรา · ทำงานวันเสาร์', source: 'JobThai · ' + SRC_SHOT, reqs: [
      R('skill', 'm', 'NX', { kw: [' nx', 'siemens nx'] }),
      R('skill', 'm', 'CATIA V5', { kw: ['catia'] }),
      R('exp', 'm', 'R&D new model, automotive part process and customer testing, feasibility and prototype', { domain: 'Automotive R&D / new model' }),
      R('skill', 'm', 'Cross-functional CAD, DWG, EPL, OSM', { kw: ['autocad', 'dwg'] }),
      R('skill', 'm', 'BOM / OSM', { kw: ['bom'] }),
      R('skill', 'm', 'ECI / ECR', { kw: ['ecr', 'engineering change'] }),
      R('skill', 'm', 'DFMEA', { kw: ['dfmea', 'fmea'] }),
      R('skill', 'm', 'Thermoforming or Press / Stamping', { kw: ['thermoform', 'stamping', 'press part', 'press/stamping'] }),
      R('other', 'm', 'ทำงานวันเสาร์'),
      R('other', 'm', 'ส่ง Resume พร้อมรูปถ่าย เงินเดือนปัจจุบัน และเงินเดือนที่ต้องการ')] },
    { slug: 'hayashi-eng-new-model', company: 'Hayashi Telempu (Thailand) Co., Ltd.', position: 'Engineer (New Model Project)', industry: 'Automotive interior parts', location: 'ชลบุรี (อมตะซิตี้)', employmentType: 'Full-time', level: 'Entry Level / Junior (0–2 ปี)', newGrad: 'ต้องมีประสบการณ์', dateOpen: '2026-11-26', website: 'http://www.htt.co.th', phone: '038-214-491-4 ต่อ 231', notes: 'รับสมัครเฉพาะใบสมัครภาษาอังกฤษ', source: 'JobThai · ' + SRC_SHOT, reqs: [
      R('age', 'm', 'Age 22–28 years old', { min: 22, max: 28 }),
      R('degree', 'm', 'Bachelor of Industrial Engineer, Mechanical or related field', { kw: ['industrial'] }),
      R('exp', 'm', 'At least 1–2 years of experience in APQP / Automotive Manufacturing', { min: 1, domain: 'APQP / Automotive Manufacturing' }),
      R('skill', 'm', 'APQP', { kw: ['apqp'] }),
      R('other', 'm', 'รับเฉพาะใบสมัครภาษาอังกฤษ (English applications only)')] }
  ]
}];
const normKey = (c, p) => norm(c).replace(/[^a-z0-9ก-๙]/g, '') + '|' + norm(p).replace(/[^a-z0-9ก-๙]/g, '');
/* Adds packs not yet applied to this data set. Returns {added, merged, skipped} or null when nothing to do. */
function applyPostingPacks(s = state) {
  if (typeof window !== 'undefined' && window.MCCC_SKIP_PACKS) return null; // test hook only (legacy suites start from empty data)
  s.meta.packs = Array.isArray(s.meta.packs) ? s.meta.packs : [];
  const res = { added: [], merged: [], skipped: [] };
  let did = false;
  POSTING_PACKS.forEach(pack => {
    if (s.meta.packs.includes(pack.id)) return;
    did = true;
    const t = nowISO();
    pack.jobs.forEach(src => {
      const reqs = src.reqs.map((r, i) => ({ id: `rq_${src.slug}_${i + 1}`, ...r }));
      const id = 'job_post_' + src.slug;
      const ex = s.jobs.find(j => j.id === id) || s.jobs.find(j => normKey(j.company, j.position) === normKey(src.company, src.position));
      if (ex) {
        if (!Array.isArray(ex.reqs) || !ex.reqs.length) { ex.reqs = reqs; ex.updatedAt = t; res.merged.push(ex.jobCode); }
        else res.skipped.push(ex.jobCode);
        return;
      }
      const { slug, reqs: _r, ...fields } = src;
      s.meta.jobSeq = (s.meta.jobSeq || 0) + 1;
      const j = { careerCategory: 'eng', country: 'ประเทศไทย', employmentType: 'Full-time', workMode: 'On-site', ...reqFieldsFrom(reqs), ...fields,
        id, jobCode: 'JOB-' + String(s.meta.jobSeq).padStart(4, '0'), status: 'wishlist', dateFound: '2026-11-28', verifiedDate: '2026-11-28', dateRecorded: todayISO(),
        reqs, docs: {}, fit: {}, followUps: [], statusHistory: [{ status: 'wishlist', at: t }], createdAt: t, updatedAt: t };
      s.jobs.push(j); res.added.push(j.jobCode);
    });
    s.meta.packs.push(pack.id);
  });
  return did ? res : null;
}
