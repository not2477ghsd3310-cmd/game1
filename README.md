# Island Survivor 3D (Mobile Web Game)

เกมเอาชีวิตรอด 3D มุมมองเฉียง เล่นผ่านเว็บบนมือถือแนวนอน

## ฟีเจอร์ในเวอร์ชันเริ่มต้น
- สนาม 3D ด้วย Three.js
- รองรับจอสัมผัส: จอยสติ๊กซ้าย + ปุ่มโจมตี + พักเกม
- 50 ด่าน เพิ่มจำนวนและความเร็วศัตรูตามด่าน
- คะแนนและสถิติสูงสุด (เก็บใน localStorage ของเบราว์เซอร์)
- อาวุธแฟนตาซี 3 แบบ: ลูกแก้วพลังงาน, บูมเมอแรงพลัง, คทาสายฟ้า
- ปรับรูปแบบตัวละครชาย/หญิง, สีเสื้อ, สีผม, ทรงผม
- เสียงประกอบแบบสังเคราะห์ด้วย Web Audio API
- Python API ที่ `/api/` ส่งข้อมูลเกมและด่าน

## โครงสร้าง
```text
survival_3d_mobile/
├── api/
│   └── index.py
├── index.html
├── style.css
├── game.js
├── vercel.json
└── README.md
```

## ทดลองในเครื่อง
ต้องมี Python 3 ติดตั้งแล้ว เปิด Terminal ในโฟลเดอร์โปรเจกต์ แล้วรัน:
```bash
python -m http.server 8000
```
เปิด `http://localhost:8000` ในเบราว์เซอร์
หมายเหตุ: API Python จะทำงานเมื่อ deploy บน Vercel; ตัวเกมหน้าเว็บทดลองในเครื่องได้โดยไม่ต้องใช้ API

## นำขึ้น GitHub
1. เข้า https://github.com แล้วเข้าสู่ระบบ
2. กด **New repository**
3. ตั้งชื่อ `island-survivor-3d` และเลือก Public หรือ Private
4. อัปโหลดไฟล์และโฟลเดอร์ทั้งหมดจาก ZIP นี้ โดยคงโครงสร้าง `api/index.py` ไว้
5. กด **Commit changes**

## นำขึ้น Vercel
1. เข้า https://vercel.com แล้วเลือก **Continue with GitHub**
2. กด **Add New → Project**
3. เลือก repository `island-survivor-3d`
4. Framework Preset เลือก **Other**
5. กด **Deploy**
6. เมื่อ Deploy เสร็จ เปิดโดเมน `.vercel.app` บนมือถือ
7. หมุนจอเป็นแนวนอน แล้วกดเริ่มเกม

## ทดสอบ Python API
เปิด `https://ชื่อโปรเจกต์.vercel.app/api/` ควรเห็น JSON ของเกมและข้อมูล 50 ด่าน

## หมายเหตุสำคัญ
- ต้องเชื่อมต่ออินเทอร์เน็ตเพื่อโหลด Three.js จาก CDN
- คะแนนสูงสุดเก็บแยกตามเบราว์เซอร์/อุปกรณ์ด้วย localStorage ไม่ได้ซิงก์ข้ามเครื่อง
- เวอร์ชันนี้เป็นต้นแบบเกม 3D ที่เล่นได้ ฟีเจอร์แต่งตัวเป็นการเปลี่ยนรูปลักษณ์พื้นฐาน และอาวุธเป็นเอฟเฟกต์แฟนตาซี ไม่ใช่อาวุธจริง
- ถ้าจะเพิ่มระบบบัญชีผู้เล่น ตารางคะแนนออนไลน์ หรือบันทึกข้ามอุปกรณ์ ต้องต่อฐานข้อมูล เช่น Supabase/Firebase
- การแสดงผล 3D อาจแตกต่างกันตามประสิทธิภาพมือถือ แนะนำเปิดใน Chrome/Safari รุ่นใหม่


## Version 2 additions
- 6 selectable hero classes: Shadow Blade, Fire Mage, Frost Knight, Engineer, Ranger, and Assassin.
- 5 enemy variants: Walker, Runner, Brute, Spitter, and Wraith.
- Player idle / run bobbing and articulated arm-leg movement.
- Earn coins from defeating enemies; coins persist in local storage.
- Upgrade shop for damage, max health, movement speed, and attack rate.
- New fantasy character roster concept art: `character_roster.png`.

Deploy the `survival_3d_mobile` folder to Vercel as before. The project uses Three.js from a CDN.
