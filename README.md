# C2C Crypto Exchange

ระบบตัวกลางแลกเปลี่ยน Cryptocurrency แบบ C2C (Customer-to-Customer) — ผู้ใช้สามารถตั้งประกาศซื้อ/ขายเหรียญ (BTC, ETH, XRP, DOGE) ด้วยเงิน Fiat (THB, USD), จับคู่คำสั่งซื้อขายกับผู้ใช้คนอื่น, โอนเหรียญหากันภายในระบบ หรือโอนออกไปยัง wallet ภายนอกได้ แนวคิดอ้างอิงจาก [Binance C2C](https://c2c.binance.com/th/trade/buy/BTC)

ทำขึ้นเพื่อส่งเป็นข้อสอบตำแหน่ง Backend Developer โดยแบ่งเป็น 2 ส่วนตามโจทย์ พร้อมเว็บหน้าบ้านเพิ่มเติมนอกเหนือจากโจทย์เพื่อสาธิตการทำงานของ API

## โครงสร้างโปรเจกต์

```
c2c-exchange/
├── backend-test/     # ข้อสอบข้อ 1 + ข้อ 2 — REST API (Node.js/TypeScript + Express + Prisma + MySQL)
├── frontend/         # ส่วนเสริม (ไม่ใช่โจทย์) — เว็บ UI (React + Vite) สำหรับใช้งานและทดสอบ API ผ่านหน้าเว็บ
└── docs/
    └── er-diagram.png   # รูป ER Diagram (ข้อ 1)
```

> โปรเจกต์นี้เป็น monorepo แบ่งเป็น 2 แอปแยกอิสระ ต้อง `npm install` และรันแยกกันคนละ terminal

---

## ข้อ 1 — ER Diagram

![ER Diagram](./docs/er-diagram.png)

ระบบมี 5 ตารางหลัก:

| ตาราง | หน้าที่ |
|---|---|
| `users` | บัญชีผู้ใช้ / ข้อมูลสำหรับ login |
| `wallets` | ยอดเงินคงเหลือของผู้ใช้ แยก 1 แถวต่อ 1 สกุลเงิน (THB, USD, BTC, ETH, XRP, DOGE) มีทั้ง `balance` (ใช้ได้จริง) และ `frozen_balance` (ถูกล็อกไว้ตอนตั้งประกาศขาย) |
| `advertisements` | ประกาศตั้งซื้อ/ขายเหรียญของผู้ใช้แต่ละคน (เทียบเท่าหน้า P2P ads ของ Binance) |
| `orders` | รายการที่เกิดขึ้นเมื่อมีผู้ใช้อีกคนกดจับคู่กับประกาศ ตามด้วย flow แจ้งโอนเงิน → ยืนยันรับเงิน → ปล่อยเหรียญ |
| `transactions` | สมุดบัญชีกลาง (ledger) บันทึกการเข้า/ออกของเงินทุกประเภท ทั้งจากการซื้อขาย, โอนภายในระบบ, และโอนเข้า/ออกนอกระบบ |

ความสัมพันธ์โดยสรุป:

```
USERS ──┬──< WALLETS ──< TRANSACTIONS
        ├──< ADVERTISEMENTS ──< ORDERS ──< TRANSACTIONS
        ├──< ORDERS (as buyer)
        └──< ORDERS (as seller)
```

คำอธิบายแต่ละตาราง/คอลัมน์แบบละเอียด ดูได้ที่ [`backend-test/src/docs/DATABASE_DESIGN.md`](./backend-test/src/docs/DATABASE_DESIGN.md) และ schema จริงที่ implement ด้วย Prisma อยู่ที่ [`backend-test/prisma/schema.prisma`](./backend-test/prisma/schema.prisma)

---

## ข้อ 2 — Backend Implementation

Implement ด้วย **Node.js + TypeScript + Express + Prisma ORM + MySQL**

| ส่วน | ตำแหน่งไฟล์ | รายละเอียด |
|---|---|---|
| Models + Relationships | `backend-test/src/models/*.model.ts` | Prisma query helper แต่ละ model เช่น `user.model.ts` มี `findWithWallets()`, `findWithAdvertisements()` ดึงข้อมูล model ที่สัมพันธ์กัน (เทียบเท่า Eloquent Relationships) |
| Controllers | `backend-test/src/controllers/*.controller.ts` | Auth, Wallet, Advertisement, Order, Transaction |
| Routes | `backend-test/src/routes/*.routes.ts` | Mount ทั้งหมดที่ `backend-test/src/routes/index.ts` |
| Services (business logic) | `backend-test/src/services/*.service.ts` | ล็อก/ปลดล็อกยอดเหรียญ, settle order แบบ atomic, โอนเงินภายใน/ภายนอก |
| Seed ข้อมูลทดสอบ | `backend-test/prisma/seed.ts` | สร้าง user, wallet, ประกาศ, order, transaction ตัวอย่าง |

รายละเอียดวิธีรันและเอกสาร API แบบเต็มอยู่ใน **[`backend-test/README.md`](./backend-test/README.md)**

---

## เว็บหน้าบ้าน (Frontend) — ส่วนเสริมนอกเหนือโจทย์

เพิ่มเว็บ UI (React + Vite) เพื่อใช้เดโมและทดสอบการทำงานของ API ที่ทำในข้อ 2 แบบเห็นภาพจริง ไม่ได้เป็นส่วนหนึ่งของโจทย์ที่กำหนด

รายละเอียด/วิธีรัน ดูที่ **[`frontend/README.md`](./frontend/README.md)**

---

## วิธี Run ทั้งโปรเจกต์ (Quick Start)

ต้องรัน 2 ส่วนพร้อมกัน คนละ terminal: **Backend API** (port 3000) และ **Frontend** (port 5173, ใช้ optional)

### สิ่งที่ต้องมี

- [Node.js](https://nodejs.org) 18 ขึ้นไป
- MySQL 8 (หรือใช้ Docker ที่เตรียมไว้ให้แล้ว ไม่ต้องติดตั้งเอง)
- Git

### 1. Clone โปรเจกต์

```bash
git clone https://github.com/ChayanontTanthanasuk/c2c-exchange.git
cd c2c-exchange
```

### 2. รัน Backend API

```bash
cd backend-test
npm install
docker compose up -d              # เริ่ม MySQL ผ่าน Docker (แนะนำ)
cp .env.example .env              # แล้วแก้ DATABASE_URL/JWT_SECRET ตามต้องการ
npx prisma migrate dev --name init
npm run seed                      # สร้างข้อมูลทดสอบ
npm run dev                       # http://localhost:3000
```

ขั้นตอนละเอียด + troubleshooting ดูที่ [`backend-test/src/docs/getting-started.md`](./backend-test/src/docs/getting-started.md)

### 3. รัน Frontend (optional)

เปิด terminal ใหม่ (เก็บ backend ให้รันค้างไว้):

```bash
cd frontend
npm install
npm run dev                       # http://localhost:5173
```

Frontend proxy request `/api/*` ไปที่ `http://localhost:3000` ให้อัตโนมัติ (ตั้งไว้ใน `vite.config.ts`) ไม่ต้องตั้งค่า `.env` เพิ่ม

### 4. Login ทดสอบ

Seed ไว้ให้ 4 บัญชี รหัสผ่านเดียวกันหมด:

| Email | Password |
|---|---|
| alice@example.com | password123 |
| bob@example.com | password123 |
| charlie@example.com | password123 |
| dana@example.com | password123 |

แต่ละบัญชีมี wallet ครบทั้ง 6 สกุล (THB, USD, BTC, ETH, XRP, DOGE) พร้อมประกาศซื้อ/ขายและประวัติธุรกรรมตัวอย่าง — รายละเอียดใน [`backend-test/prisma/seed.ts`](./backend-test/prisma/seed.ts)

---

## ฟีเจอร์หลักตามโจทย์

- [x] สร้างบัญชีผู้ใช้ (register/login ด้วย JWT, password hash ด้วย bcrypt)
- [x] ตั้งประกาศซื้อ-ขาย Cryptocurrency (BTC, ETH, XRP, DOGE) ด้วยเงิน Fiat (THB, USD)
- [x] จับคู่คำสั่งซื้อขายกับผู้ใช้อื่นในระบบ (สร้าง Order จากประกาศ → แจ้งโอนเงิน → ผู้ขายยืนยัน → ปล่อยเหรียญอัตโนมัติ)
- [x] โอนเหรียญให้ผู้ใช้อื่นภายในระบบ (internal transfer)
- [x] โอนเหรียญออกไปนอกระบบ (external transfer ไปยัง address ภายนอก)
- [x] บันทึกการโอนเงินและซื้อ-ขายแลกเปลี่ยนทุกรายการลง ledger (`transactions`)

---

## เอกสารเพิ่มเติม

| เอกสาร | อธิบาย |
|---|---|
| [`backend-test/README.md`](./backend-test/README.md) | วิธีรัน backend + API endpoint list + ตัวอย่าง curl |
| [`backend-test/src/docs/getting-started.md`](./backend-test/src/docs/getting-started.md) | วิธีติดตั้งแบบละเอียดทีละขั้น + troubleshooting |
| [`backend-test/src/docs/api-reference.md`](./backend-test/src/docs/api-reference.md) | API reference แบบเต็ม (request/response ทุก endpoint) |
| [`backend-test/src/docs/DATABASE_DESIGN.md`](./backend-test/src/docs/DATABASE_DESIGN.md) | คำอธิบาย ER Diagram / schema แบบละเอียดทุกคอลัมน์ |
| [`frontend/README.md`](./frontend/README.md) | วิธีรันเว็บหน้าบ้าน + หน้าที่มีให้ใช้งาน |

## Tech Stack

| ส่วน | เทคโนโลยี |
|---|---|
| Backend | Node.js, TypeScript, Express, Prisma ORM, MySQL, JWT, bcrypt, Zod |
| Frontend | React 18, TypeScript, Vite, React Router, Axios |
