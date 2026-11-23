# การรันระบบ Helpdesk โดยไม่ใช้ Docker

ใช้เมื่อติดตั้ง Docker ไม่สำเร็จ หรือเครื่องรัน Docker ไม่ไหว วิธีนี้รัน 3 ส่วนแยกกันบนเครื่องของนิสิตเอง ได้แก่ ฐานข้อมูล API และหน้าเว็บ ผลที่ได้เหมือนการรันด้วย `docker compose` ทุกประการ ที่อยู่และบัญชีทดลองเป็นชุดเดียวกับใน `README.md`

วิธีนี้ไม่มี phpMyAdmin ถ้าต้องการดูข้อมูลในตาราง ใช้เครื่องมืออื่นที่ต่อ MySQL ได้ เช่น MySQL Workbench หรือส่วนขยายของ VS Code

## 1. สิ่งที่ต้องติดตั้ง

| รายการ | หมายเหตุ |
|---|---|
| Node.js | ระบบพัฒนาและทดสอบกับ Node 22 ให้ติดตั้ง Node.js 22 (LTS) |
| MySQL 8.4 หรือ MariaDB 10.11 ขึ้นไป | ติดตั้งเป็นบริการในเครื่อง ให้ฟังที่พอร์ต 3306 |

ชุดทดสอบของระบบรันกับ MariaDB 10.11 เท่านั้น ยังไม่ได้ยืนยันกับ MySQL 8.4 ถ้าพบปัญหาที่เกี่ยวกับฐานข้อมูล ให้แจ้งผู้สอน

## 2. สร้างฐานข้อมูลและผู้ใช้

เปิดโปรแกรมไคลเอนต์ของ MySQL ด้วยผู้ใช้ `root` (เช่น `mysql -u root -p` ใน Terminal) แล้วรันคำสั่งต่อไปนี้

```sql
CREATE DATABASE helpdesk CHARACTER SET utf8mb4;
CREATE USER 'helpdesk'@'%' IDENTIFIED BY 'helpdesk';
GRANT ALL PRIVILEGES ON helpdesk.* TO 'helpdesk'@'%';
FLUSH PRIVILEGES;
```

ตรวจว่าต่อได้

```
mysql -h 127.0.0.1 -u helpdesk -phelpdesk helpdesk -e "SELECT 1"
```

ไม่ต้องสร้างตาราง ระบบสร้างตารางและข้อมูลตัวอย่างเองเมื่อ API เริ่มทำงานครั้งแรก

## 3. ติดตั้งแพ็กเกจ

เปิด Terminal สองหน้าต่าง หน้าต่างแรกสำหรับ API

```
cd sample-system/api
npm ci
```

หน้าต่างที่สองสำหรับหน้าเว็บ

```
cd sample-system/web
npm ci
```

## 4. รัน API

API ต้องมีตัวแปร `JWT_SECRET` ก่อนเริ่ม วิธีตั้งต่างกันตามระบบปฏิบัติการ ใช้ค่า `dev-secret-for-class-only` ให้ตรงกับที่ใช้ใน Docker

macOS และ Linux

```
cd sample-system/api
JWT_SECRET=dev-secret-for-class-only npm start
```

Windows PowerShell

```
cd sample-system\api
$env:JWT_SECRET = "dev-secret-for-class-only"
npm start
```

Windows Command Prompt (cmd)

```
cd sample-system\api
set JWT_SECRET=dev-secret-for-class-only
npm start
```

ครั้งแรกใช้เวลาสร้างข้อมูลตัวอย่าง 10,000 เรื่อง รอจนเห็นบรรทัด `Helpdesk API listening on port 3000` ถ้าเห็น `Waiting for database` ซ้ำหลายครั้ง แสดงว่าต่อฐานข้อมูลไม่ได้ ให้ตรวจข้อ 2 และตรวจว่าบริการ MySQL เปิดอยู่

ตรวจว่า API ทำงาน

```
curl http://localhost:3000/api/health
```

ควรได้ `{"status":"ok"}`

## 5. รันหน้าเว็บ

ในหน้าต่างที่สอง

```
cd sample-system/web
npm run dev
```

เปิดเบราว์เซอร์ไปที่ http://localhost:5173 แล้วเข้าสู่ระบบด้วยบัญชีทดลองใน `README.md` หน้าเว็บส่งคำขอ `/api` ไปที่ API พอร์ต 3000 ให้เอง ไม่ต้องตั้งค่าเพิ่ม

## 6. หยุดระบบและเริ่มใหม่

หยุด API และหน้าเว็บด้วย `Ctrl+C` ในแต่ละหน้าต่าง ข้อมูลยังอยู่ในฐานข้อมูล

ล้างข้อมูลกลับสู่สภาพเริ่มต้น ให้หยุด API แล้วรันใน MySQL

```sql
DROP DATABASE helpdesk;
CREATE DATABASE helpdesk CHARACTER SET utf8mb4;
GRANT ALL PRIVILEGES ON helpdesk.* TO 'helpdesk'@'%';
```

จากนั้นเริ่ม API ใหม่ ระบบสร้างข้อมูลตัวอย่างอีกครั้ง

## 7. ปัญหาที่พบบ่อย

| อาการ | สาเหตุที่เป็นไปได้ | วิธีแก้ |
|---|---|---|
| `Waiting for database` ซ้ำ | บริการ MySQL ไม่ได้เปิด หรือผู้ใช้ `helpdesk` ยังไม่ถูกสร้าง | เปิดบริการ ทำข้อ 2 ใหม่ |
| `Missing required environment variable` | ไม่ได้ตั้ง `JWT_SECRET` ในหน้าต่างเดียวกับที่รัน `npm start` | ตั้งตัวแปรตามข้อ 4 |
| หน้าเว็บขึ้นแต่เข้าสู่ระบบไม่ได้ | API ยังไม่เริ่มหรือล้ม | ดูข้อความใน Terminal ของ API |
| `EADDRINUSE` พอร์ต 3000 หรือ 5173 | มีโปรแกรมอื่นหรือ Docker ใช้พอร์ตนั้นอยู่ | ปิดโปรแกรมนั้น หรือหยุด `docker compose` |
| ตั้งค่าตัวแปรแล้วแต่ API ไม่เห็นค่า | ตั้งในหน้าต่างอื่น หรือใช้คำสั่งผิดชนิดกับ Terminal ที่เปิดอยู่ | ตรวจว่าใช้คำสั่งของ PowerShell, cmd หรือ bash ให้ตรงกับที่ใช้ |

## 8. สถานะการทดสอบของเอกสารนี้

ขั้นตอนทั้งหมดผ่านการลองรันบน Linux กับ Node 22 และ MariaDB 10.11 ครบ ตั้งแต่สร้างผู้ใช้ฐานข้อมูล ติดตั้งแพ็กเกจ รัน API ที่สร้างข้อมูล 10,000 เรื่อง รันหน้าเว็บ และเข้าสู่ระบบ ส่วนที่ยังไม่เคยลองจริงมี 3 อย่าง คือคำสั่งของ Windows (PowerShell และ cmd) การใช้กับ MySQL 8.4 และขั้นตอนล้างข้อมูลในข้อ 6
