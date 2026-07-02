# C2C Exchange — Frontend

เว็บ UI สำหรับใช้งานและทดสอบ [Backend API](../backend-test) ของระบบ C2C Crypto Exchange สร้างด้วย React + Vite

> ส่วนนี้ทำเพิ่มเติมนอกเหนือจากโจทย์ข้อสอบ (ซึ่งกำหนดแค่ ER Diagram + Backend) เพื่อให้เห็นภาพการทำงานของ API ผ่านหน้าเว็บจริงแทนการยิง curl/Postman อย่างเดียว

## Tech Stack

- React 18 + TypeScript
- Vite 6 (dev server / build)
- React Router — routing
- Axios — เรียก API พร้อม interceptor แนบ JWT token อัตโนมัติ

## ก่อนเริ่ม

ต้องรัน **Backend API** ให้ทำงานอยู่ที่ `http://localhost:3000` ก่อน (ดูวิธีรันที่ [`../backend-test/README.md`](../backend-test/README.md)) เพราะหน้าเว็บนี้ไม่มีข้อมูลของตัวเอง เรียกข้อมูลทั้งหมดผ่าน backend API

## วิธี Run

```bash
cd frontend
npm install
npm run dev
```

เปิดเบราว์เซอร์ที่ `http://localhost:5173`

ไม่ต้องตั้งค่า `.env` — คำขอ `/api/*` จะถูก proxy ไปที่ `http://localhost:3000` ให้อัตโนมัติผ่าน `vite.config.ts` (ถ้า backend รันอยู่คนละ port ให้แก้ค่า `proxy` ในไฟล์นี้)

### คำสั่งอื่นๆ

```bash
npm run build      # type-check + build production ไปที่ dist/
npm run preview    # preview production build ที่ build ไว้
```

## Login ทดสอบ

ใช้บัญชีที่ seed ไว้จากฝั่ง backend ได้เลย (ดู [`../backend-test/prisma/seed.ts`](../backend-test/prisma/seed.ts)):

| Email | Password |
|---|---|
| alice@example.com | password123 |
| bob@example.com | password123 |
| charlie@example.com | password123 |
| dana@example.com | password123 |

หรือกด **Register** เพื่อสมัครบัญชีใหม่ (จะได้ THB wallet ว่างมาให้อัตโนมัติ)

## หน้าที่มีให้ใช้งาน

| หน้า | Path | Login? | รายละเอียด |
|---|---|---|---|
| Marketplace | `/` | ไม่ต้อง (ต้อง login ตอนกดซื้อ/ขาย) | รายการประกาศซื้อ/ขายทั้งหมด กรองตาม Buy/Sell, เหรียญ, สกุลเงิน Fiat — กดเพื่อเปิด order ได้ทันที |
| Login / Register | `/login`, `/register` | - | เข้าสู่ระบบ / สมัครสมาชิก |
| My Wallets | `/wallets` | ✅ | ดูยอดคงเหลือ (available + locked) แยกตามสกุลเงิน, เพิ่ม wallet สกุลใหม่ |
| My Orders | `/orders` | ✅ | ดู order ฝั่งซื้อ/ขายแยกแท็บ พร้อมปุ่ม "แจ้งโอนเงิน" (buyer), "ยืนยันรับเงิน" (seller), "ยกเลิก" ตาม flow ของ order |
| Post Ad | `/ads/create` | ✅ | ลงประกาศตั้งซื้อ/ขายเหรียญใหม่ |
| API Tester | `/tester` | ไม่ต้อง (ใส่ token เองได้) | เครื่องมือคล้าย Postman ในตัว ไล่ยิง endpoint ของ backend ได้ครบทุกตัวพร้อมตัวอย่าง body/param ในตัว |

## โครงสร้างโฟลเดอร์

```
frontend/
├── src/
│   ├── api/client.ts         # axios instance + แนบ JWT token / redirect เมื่อ 401
│   ├── context/AuthContext.tsx  # เก็บสถานะ user/token ใน localStorage
│   ├── components/Navbar.tsx
│   └── pages/                # 1 ไฟล์ต่อ 1 หน้า ตามตารางด้านบน
├── index.html
├── vite.config.ts            # ตั้งค่า dev server + proxy ไป backend
└── package.json
```
