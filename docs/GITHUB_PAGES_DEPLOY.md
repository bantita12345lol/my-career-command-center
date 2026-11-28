# ขึ้นเว็บด้วย GitHub Pages (ฟรี ไม่ต้องเขียนโค้ด)

ผลลัพธ์: ได้ลิงก์ `https://<username>.github.io/my-career-command-center/` เปิดได้จากทุกเครื่อง

> หมายเหตุ: GitHub Pages แบบฟรีต้องใช้ Repository แบบ **Public** หมายถึงทุกคนดู "ไฟล์แอป" ได้
> แต่ **ไม่เห็นข้อมูลการสมัครงานของคุณ** เพราะข้อมูลอยู่ใน Browser ของคุณเท่านั้น
> อ่านหัวข้อ "ข้อมูลตั้งต้นใน Repository" ใน README ก่อน Push

## วิธีที่ 1: อัปโหลดผ่านหน้าเว็บ GitHub (ง่ายที่สุด)

1. สมัคร/เข้าสู่ระบบ https://github.com
2. มุมขวาบน กด **+** → **New repository**
   - Repository name: `my-career-command-center` (ใช้ชื่ออื่นได้ ลิงก์จะเปลี่ยนตาม)
   - เลือก **Public** → กด **Create repository**
3. ในหน้า Repository กด **uploading an existing file** (หรือ **Add file → Upload files**)
4. แตกไฟล์ `my-career-command-center.zip` ในคอมพิวเตอร์ แล้ว **ลากไฟล์และโฟลเดอร์ทั้งหมดที่อยู่ข้างใน**
   (index.html, manifest.json, service-worker.js, offline.html, css, js, icons, assets, docs, README.md) ไปวาง
   - ต้องให้ `index.html` อยู่ชั้นบนสุดของ Repository ไม่ใช่อยู่ในโฟลเดอร์ซ้อน
   - ไฟล์ `.nojekyll` เป็นไฟล์ซ่อน หน้าเว็บอาจไม่อัปโหลดให้ ไม่เป็นไร แอปนี้ทำงานได้โดยไม่ต้องมี
     (ถ้าอยากเพิ่ม: Add file → Create new file → ตั้งชื่อ `.nojekyll` → Commit)
5. กด **Commit changes**
6. ไปที่ **Settings → Pages**
   - Source: **Deploy from a branch**
   - Branch: **main** และโฟลเดอร์ **/ (root)** → **Save**
7. รอ 1–3 นาที รีเฟรชหน้า Settings → Pages จะเห็น "Your site is live at ..." กดลิงก์เพื่อเปิด
8. เปิดครั้งแรกด้วยอินเทอร์เน็ต 1 ครั้ง แอปจะเก็บไฟล์ระบบไว้ใช้ออฟไลน์

## วิธีที่ 2: ใช้ Git (สำหรับผู้ที่ใช้ Terminal)

```bash
cd my-career-command-center
git init -b main
git add .
git commit -m "My Career Command Center v1.0.0"
git remote add origin https://github.com/<username>/my-career-command-center.git
git push -u origin main
```
แล้วตั้งค่า Settings → Pages เหมือนข้อ 6

## อัปเดตเวอร์ชัน

1. แก้ไฟล์ แล้ว **เปลี่ยน `const VERSION` ใน `service-worker.js`** (เช่น `'1.0.1'`)
2. อัปโหลดไฟล์ที่แก้ทับของเดิม (Add file → Upload files) หรือ `git push`
3. รอ GitHub Pages Deploy 1–3 นาที (ดูสถานะที่แท็บ **Actions**)
4. เปิดแอป จะเห็นแถบ "มีเวอร์ชันใหม่ของแอป" กด **อัปเดตตอนนี้** ข้อมูลไม่หาย
   ถ้าไม่เห็นแถบ ให้ปิดแอปแล้วเปิดใหม่ (Browser ตรวจเวอร์ชันใหม่ตอนเปิดหน้า)

## ข้อควรระวัง

- **อย่าเปลี่ยนชื่อ Repository หรือ Username หลังเริ่มใช้งานจริง** เพราะลิงก์จะเปลี่ยน และ Browser จะมองเป็นเว็บใหม่
  ข้อมูลเดิมจะไม่ตามไป ถ้าจำเป็นต้องเปลี่ยน ให้ Export JSON จากลิงก์เดิมก่อน แล้ว Import ในลิงก์ใหม่
- อย่าอัปโหลดไฟล์ Backup (`MyCareer_Backup_*.json`) หรือไฟล์ CSV ขึ้น Repository เพราะ Public จะเปิดเผยข้อมูลส่วนตัว
- อย่าใส่ API key / Secret ใด ๆ ในไฟล์แอป
- ทุกไฟล์ใช้ relative path จึงทำงานได้ทั้งบน `username.github.io/ชื่อrepo/` และบนโดเมนของตัวเอง (Custom domain)
- ตรวจแล้วในเครื่องทดสอบ: เสิร์ฟจาก path ย่อย `/my-career-command-center/` โหลดครบไม่มี 404 (P01)
  ส่วนการ Deploy บน github.io จริง **ยังไม่ได้ทดสอบ** เพราะเครื่องทดสอบออกอินเทอร์เน็ตไม่ได้

## ทางเลือกอื่นที่ใช้ไฟล์ชุดเดียวกันได้

Netlify Drop (ลากโฟลเดอร์ไปวางที่ app.netlify.com/drop), Cloudflare Pages, Vercel ใช้ได้เช่นกัน
เพราะเป็นไฟล์ static ล้วน ต้องเป็น **HTTPS** เท่านั้น Service Worker และการติดตั้งจึงจะทำงาน
