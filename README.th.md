# TheraTax

[English](README.md)

TheraTax เป็นสมุดบัญชีของนักนวดที่ทำอาชีพอิสระในสหราชอาณาจักร แอปบันทึกรายได้จากการนวดทีละคน บันทึกรายจ่ายพร้อมใบเสร็จเมื่อมีไฟล์ ออกใบแจ้งหนี้จากแถวที่บันทึกไว้ แล้วประมาณ Income Tax กับ Class 4 National Insurance ของปีภาษีที่บรรจุวันนี้ ตั้งแต่ปี 2026–27 เป็นต้นไป

ตัวเลขมีไว้สำหรับวางแผน เป็นการประมาณการ ไม่ใช่แบบยื่นภาษี และไม่ใช่คำแนะนำ

## สิ่งที่ทำได้

- สมัครและเข้าสู่ระบบ Remember me เก็บเซสชัน 7 วัน ถ้าไม่ติ๊ก เซสชันอยู่ 1 วัน ลืมรหัสผ่านแล้วระบบส่งลิงก์ทางอีเมล API ไม่คืนโทเค็น
- บันทึกชื่อธุรกิจ ที่อยู่ที่พิมพ์บนใบแจ้งหนี้ และอัตราต่อชั่วโมงเริ่มต้น บัญชีใหม่เริ่มที่ £25
- เก็บที่ทำงาน ลูกค้า ชนิดการพร้อมอัตราต่อชั่วโมง การันตีวันธรรมดาและวันหยุดสุดสัปดาห์ และค่าเพิ่มแบบจำนวนคงที่ บัญชีใหม่เริ่มที่การันตีวันธรรมดา £100 และการันตีวันหยุดสุดสัปดาห์ £150
- ตั้งวันทำงานหนึ่งครั้ง: หนึ่งวัน หนึ่งที่ทำงาน และลูกค้าได้หลายคน ลำดับในรายการคือเลขลูกค้าของวันนั้น
- บันทึกการนวดทีละคน ช่องชั่วโมงว่างได้เมื่อลูกค้ามาไม่ถึงหนึ่งชั่วโมง และกลับมาแก้เวลาของแถวที่บันทึกแล้วได้ ยอดแถวคือค่าเวลาบวกค่าเพิ่ม ถ้าไม่เลือกชนิดการ ใช้อัตราต่อชั่วโมงเริ่มต้น
- เงินที่ได้รับในวันที่มีการนวดอย่างน้อยหนึ่งแถว คือยอดการของวัน หรือการันตีของวันนั้น อย่างที่สูงกว่า วันที่ยังไม่มีแถวการอยู่ที่ศูนย์
- บันทึกรายจ่ายด้วยวันที่ ผู้รับเงิน รายละเอียด จำนวนเงิน และประเภท แนบ JPEG, PNG, WebP หรือ PDF ได้หนึ่งไฟล์ ไม่เกิน 10 MiB ลิงก์เปิดไฟล์อยู่ได้ 15 นาที
- ออกใบแจ้งหนี้ให้ที่ทำงานหรือลูกค้า สำหรับหนึ่งวัน หนึ่งสัปดาห์ หรือหนึ่งเดือน จากแถวที่บันทึกแล้ว ดาวน์โหลด PDF แล้วทำเครื่องหมายว่าจ่ายแล้ว การจ่ายไม่สร้างแถวรายได้แถวที่สอง และไม่เปลี่ยนยอดภาษี
- ดูเดือนนี้บนแดชบอร์ด และอ่านประมาณการของปีภาษีที่รองรับ หน้า Income, Expenses และ Tax summary สลับปีที่รองรับได้ เงินที่กันไว้เป็นตัวเลขที่ผู้ใช้พิมพ์ ระบบเก็บไว้ และไม่นำไปรวมในประมาณการ

## หน้าจอ

ไคลเอนต์อยู่ที่ http://localhost:5173 ถ้ายังไม่มีเซสชัน เปิดได้เฉพาะหน้าเข้าสู่ระบบ สมัครสมาชิก และลืมรหัสผ่าน

| เส้นทาง | หน้า |
| --- | --- |
| `/` | เข้าสู่ระบบ |
| `/register` | สมัครสมาชิก หลังจากนั้นแอปเปิดหน้าตั้งค่าธุรกิจ |
| `/forgot-password` | ขออีเมลรีเซ็ต แล้วตั้งรหัสผ่านใหม่จากลิงก์ |
| `/work-setting` | ตั้งวันที่ ที่ทำงาน และลูกค้าของวันนั้น |
| `/dashboard` | ยอดเดือนนี้ กำไรปีภาษี และกิจกรรมล่าสุด |
| `/log` | บันทึกการนวดทีละคน |
| `/income` | แถวการนวดของปีภาษีที่รองรับ |
| `/expenses` | รายจ่าย ประเภท และใบเสร็จเมื่อมีไฟล์ |
| `/invoices` | ดูตัวอย่าง ออกใบแจ้งหนี้ ทำเครื่องหมายว่าจ่ายแล้ว และดาวน์โหลด PDF |
| `/tax` | ประมาณการภาษีของปีภาษีที่รองรับ และเงินที่กันไว้แล้ว |
| `/directory` | ที่ทำงาน ลูกค้า ชนิดการ การันตี และค่าเพิ่ม |
| `/settings` | บัญชี ชื่อธุรกิจ ที่อยู่ และอัตราต่อชั่วโมงเริ่มต้น |

## ภาพหน้าจอ

<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/sign-in.png" alt="หน้าเข้าสู่ระบบ">
      <br><strong>เข้าสู่ระบบ</strong>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/register.png" alt="หน้าสมัครสมาชิก">
      <br><strong>สมัครสมาชิก</strong>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/forgot-password.png" alt="หน้ารีเซ็ตรหัสผ่าน">
      <br><strong>รีเซ็ตรหัสผ่าน</strong>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/work-setting.png" alt="หน้าตั้งวันทำงาน">
      <br><strong>ตั้งวันทำงาน</strong>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/dashboard.png" alt="แดชบอร์ด">
      <br><strong>แดชบอร์ด</strong>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/add-transaction.png" alt="บันทึกการนวด">
      <br><strong>บันทึกการนวด</strong>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/income.png" alt="หน้ารายรับ">
      <br><strong>รายรับ</strong>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/expenses.png" alt="หน้ารายจ่าย">
      <br><strong>รายจ่าย</strong>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/invoices.png" alt="หน้าใบแจ้งหนี้">
      <br><strong>ใบแจ้งหนี้</strong>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/invoice-preview.png" alt="ตัวอย่างใบแจ้งหนี้ให้ที่ทำงาน">
      <br><strong>ตัวอย่างใบแจ้งหนี้</strong>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/directory.png" alt="ที่ทำงานและลูกค้า">
      <br><strong>ที่ทำงานและลูกค้า</strong>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/business-settings.png" alt="ตั้งค่าธุรกิจ">
      <br><strong>ตั้งค่าธุรกิจ</strong>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/tax-summary.png" alt="สรุปภาษี">
      <br><strong>สรุปภาษี</strong>
    </td>
    <td width="50%"></td>
  </tr>
  <tr>
    <td colspan="2" align="center" valign="top">
      <img src="docs/screenshots/invoice-pdf.png" alt="ตัวอย่างไฟล์ PDF ใบแจ้งหนี้ให้ Harbour Clinic" width="70%">
      <br><strong>PDF ใบแจ้งหนี้</strong>
    </td>
  </tr>
</table>

## เทคโนโลยี

- API: NestJS 12, TypeScript, Node.js 24
- ฐานข้อมูล: PostgreSQL 16 ผ่าน Prisma 7
- ไฟล์ใบเสร็จ: ที่เก็บแบบ S3 (MinIO ใน Docker)
- PDF ใบแจ้งหนี้: pdf-lib
- อีเมลรีเซ็ตรหัส: Resend
- ไคลเอนต์: React 19, React Router 7, Vite

API ฟังที่ http://localhost:3000 ไคลเอนต์เรียกต้นทางนี้ และ CORS อนุญาตเฉพาะ http://localhost:5173 ไม่มีคำนำหน้า `/api` สัญญา HTTP อยู่ที่ [docs/api-spec.md](docs/api-spec.md)

ไคลเอนต์เป็นเว็บสำหรับเบราว์เซอร์บนคอมพิวเตอร์ และความกว้างระดับมือถือ หน้าตาเปลี่ยนที่ 980px และ 640px เปิดที่ http://localhost:5173

เกณฑ์ตรวจรับและผลการทดสอบอยู่ที่ [docs/capstone.md](docs/capstone.md)

## สิ่งที่ต้องมี

- Node.js 24
- Docker สำหรับ PostgreSQL และ MinIO

## เริ่มใช้งาน

จากรากของรีโพซิทอรี:

```bash
docker compose up -d
npm install
npm install --prefix client
```

สร้าง `.env` ที่รากของรีโพซิทอรี อย่าคอมมิตไฟล์นี้ ค่าด้านล่างตรงกับ `docker-compose.yml` และใช้บนเครื่องนี้เท่านั้น

```
DATABASE_URL=postgresql://theratax:theratax@localhost:5432/theratax_dev
S3_ENDPOINT=http://localhost:9000
S3_ACCESS_KEY=theratax
S3_SECRET_KEY=theratax-secret
S3_BUCKET=receipts
CLIENT_ORIGIN=http://localhost:5173
RESEND_API_KEY=re_your_key
MAIL_FROM=TheraTax <beth.t@example.com>
```

`RESEND_API_KEY` มาจาก Resend ถ้ายังไม่ยืนยันโดเมน Resend จะส่งได้เฉพาะอีเมลของเจ้าของบัญชี อย่าใส่คีย์จริงลง git

ใส่สคีมาและสร้างไคลเอนต์ของ Prisma ไคลเอนต์ที่สร้างขึ้นไม่อยู่ใน git

```bash
npx prisma migrate dev
npx prisma generate
```

เปิด API กับไคลเอนต์คนละเทอร์มินัล:

```bash
npm run start:dev
```

```bash
npm run dev --prefix client
```

`GET http://localhost:3000/` ตอบ `TheraTax. Calm books. Clear mind.` เปิด http://localhost:5173 แล้วสมัครบัญชี

ตอนเริ่มทำงาน API สร้างบัคเก็ตใบเสร็จให้ถ้ายังไม่มี คอนโซลของ MinIO อยู่ที่ http://localhost:9001 (ผู้ใช้ `theratax` รหัสผ่าน `theratax-secret`)

ใบเสร็จสมมติสำหรับลองแนบรายจ่ายอยู่ที่ [docs/samples/receipt-demo.pdf](docs/samples/receipt-demo.pdf) ใช้ข้อมูลสมมติเท่านั้น

ล้างข้อมูล Docker บนเครื่องนี้ ทั้งฐานข้อมูลและไฟล์ใบเสร็จ:

```bash
docker compose down -v
```

จากนั้นรัน `docker compose up -d` และ `npx prisma migrate dev` อีกครั้งก่อนเปิด API

## การทดสอบ

```bash
npm test
```

`npm test` รันเทสต์หน่วยของเงินที่ได้รับในวันนั้น ประมาณการภาษี และบรรทัดใบแจ้งหนี้ ฟังก์ชันเหล่านี้ไม่คุยกับฐานข้อมูล

## โครงสร้างโปรเจกต์

```
src/auth/            สมัคร เข้าสู่ระบบ เซสชัน รีเซ็ตรหัสผ่าน
src/mail/            อีเมลรีเซ็ตรหัสผ่าน
src/business/        ชื่อ ที่อยู่ อัตราต่อชั่วโมงเริ่มต้น
src/directory/       ที่ทำงาน ลูกค้า ชนิดการ การันตี ค่าเพิ่ม
src/work-days/       หนึ่งวัน หนึ่งที่ทำงาน ลูกค้าตามลำดับ
src/treatments/      ทีละคน และยอดที่ได้รับในวันนั้น
src/expenses/        รายจ่ายและประเภท
src/upload/          ไฟล์ใบเสร็จและลิงก์ 15 นาที
src/invoices/        ใบแจ้งหนี้จากแถวที่บันทึกไว้ และ PDF
src/tax-engine/      เงินรายวัน ภาษี และวันที่ของปีภาษี
src/prisma/          ที่เดียวที่สร้างไคลเอนต์ของ Prisma
prisma/schema.prisma
client/src/pages/    หน้าจอด้านบน
docs/api-spec.md     สัญญา HTTP
docs/samples/        ใบเสร็จและบันทึกสมมติสำหรับเดโม
```

ปีภาษีเริ่ม 6 เมษายน ถึง 5 เมษายน ปีที่รองรับเริ่มจาก 2026 จนถึงปีภาษีที่บรรจุวันนี้ในลอนดอน อัตราที่ใช้เป็นของอังกฤษ เวลส์ และไอร์แลนด์เหนือ

## ข้อจำกัดที่ยังพบ

- ตัวเลขภาษีเป็นค่าประมาณสำหรับวางแผน ไม่ใช่แบบยื่นภาษี และไม่ใช่คำแนะนำ หน้า Tax summary ขึ้นชื่อปีที่เลือก เช่น `This is an estimate for 2026-27.`
- ไฟล์สมมติสำหรับเดโมอยู่ที่ `docs/samples/` ใช้ข้อมูลสมมติเท่านั้น
- รีเซ็ตรหัสผ่านต้องมี `RESEND_API_KEY`, `MAIL_FROM` และ `CLIENT_ORIGIN` ถ้ายังไม่ยืนยันโดเมนใน Resend จดหมายไปได้เฉพาะอีเมลของเจ้าของบัญชี
