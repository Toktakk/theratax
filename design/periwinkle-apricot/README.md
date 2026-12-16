# Periwinkle & Apricot

พาเลตต์ของ TheraTax สำหรับหน้าเว็บและสไลด์นำเสนอ เปิด `swatches.html` ในเบราว์เซอร์แล้วแคปไปวางบนสไลด์ได้ ค่าสีอยู่ด้านล่างและใน `palette.css`

## สีหลัก

| บทบาท | ชื่อ | HEX | RGB |
| --- | --- | --- | --- |
| Primary | Friendly Periwinkle | `#5B6AD0` | 91, 106, 208 |
| Secondary | Cloud Lavender | `#EEF0FB` | 238, 240, 251 |
| Accent | Soft Apricot | `#FB923C` | 251, 146, 60 |
| Background | Snow Mist | `#F8FAFC` | 248, 250, 252 |
| Text | Midnight Ink | `#1E293B` | 30, 41, 59 |

## สีช่วย ที่ใช้คู่กันบนเว็บ

| บทบาท | HEX | RGB | ใช้เมื่อ |
| --- | --- | --- | --- |
| Muted text | `#475569` | 71, 85, 105 | คำอธิบาย วันที่ ป้ายกำกับ |
| Line | `#E2E8F0` | 226, 232, 240 | เส้นขอบช่องและกรอบการ์ด |
| Card | `#FFFFFF` | 255, 255, 255 | พื้นการ์ดบน Snow Mist |
| On primary | `#FFFFFF` | 255, 255, 255 | ตัวหนังสือบนปุ่ม Periwinkle |
| On accent | `#1E293B` | 30, 41, 59 | ตัวหนังสือบนพื้น Apricot |
| Income | `#10B981` | 16, 185, 129 | รายรับ สถานะสำเร็จ และคำว่า Paid |
| Danger | `#9D2C2C` | 157, 44, 44 | ข้อผิดพลาดและรายจ่าย |

## วิธีใช้บนสไลด์

- พื้นสไลด์ใช้ Snow Mist ตัวหนังสือใช้ Midnight Ink
- หัวข้อหรือปุ่มที่อยากให้ตาไปตกใช้ Friendly Periwinkle ตัวหนังสือบนพื้นนี้ใช้สีขาว
- พื้นรอง เช่น แถบข้างหรือกล่องไฮไลต์ ใช้ Cloud Lavender
- Soft Apricot เป็นจุดเล็ก จุดในโลโก้ หรือไฮไลต์สั้น ตัวหนังสือบนพื้นนี้ใช้ Midnight Ink
- แถบรายรับและคำว่า Paid ใช้ Income `#10B981` แถบรายจ่ายใช้ Danger
- ลิงก์และข้อความเล็กใช้ Friendly Periwinkle ไม่ใช้ Apricot เป็นสีตัวหนังสือบนพื้นขาว

## บนเว็บ

ตัวแปรอยู่ใน `client/src/styles.css` แถบข้างเป็น Cloud Lavender หน้าที่เลือกอยู่และปุ่มหลักเป็น Friendly Periwinkle พื้นหน้าเป็น Snow Mist ชิ้นล่างของโลโก้เป็น Soft Apricot
