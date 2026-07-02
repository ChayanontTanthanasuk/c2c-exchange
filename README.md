# C2C Crypto Exchange

ระบบตัวกลางแลกเปลี่ยน Cryptocurrency แบบ C2C (Customer-to-Customer) — ผู้ใช้ตั้งประกาศซื้อ/ขายเหรียญ (BTC, ETH, XRP, DOGE) ด้วยเงิน Fiat (THB, USD) จับคู่ซื้อขายกับผู้ใช้คนอื่นในระบบ โอนเหรียญหากันภายในระบบ หรือโอนออกไปยัง wallet ภายนอกได้ แนวคิดอ้างอิงจาก [Binance C2C](https://c2c.binance.com/th/trade/buy/BTC)

ทำขึ้นเพื่อส่งเป็นข้อสอบตำแหน่ง Backend Developer (ข้อ 1: ออกแบบ ER Diagram, ข้อ 2: implement ด้วย Node.js) โดยมีเว็บหน้าบ้าน (`frontend/`) เพิ่มเติมนอกเหนือจากโจทย์ ไว้สาธิต/ทดสอบการทำงานของ API ผ่านเบราว์เซอร์

โปรเจกต์แบ่งเป็น 2 ส่วน ต้องรันแยกกันคนละ terminal:

```
c2c-exchange/
├── backend-test/   ← REST API (Node.js + TypeScript + Express + Prisma + MySQL)  รันที่ port 3000
└── frontend/       ← เว็บ UI (React + Vite)  รันที่ port 5173
```

---

## วิธีรันโปรเจกต์ (ทำตามลำดับตั้งแต่ต้น)

### สิ่งที่ต้องติดตั้งไว้ก่อน

| เครื่องมือ | เวอร์ชัน |
|---|---|
| [Node.js](https://nodejs.org) | 18 ขึ้นไป |
| Docker Desktop (สำหรับรัน MySQL) | — หรือจะติดตั้ง MySQL 8 เองก็ได้ |
| Git | — |

### 1) Clone โปรเจกต์

```bash
git clone https://github.com/ChayanontTanthanasuk/c2c-exchange.git
cd c2c-exchange
```

### 2) รัน Backend (API)

```bash
cd backend-test
npm install
```

**เริ่มฐานข้อมูล MySQL ด้วย Docker** (ไม่ต้องสร้าง database เอง มีสคริปต์เตรียมให้แล้ว):

```bash
docker compose up -d
```

รอประมาณ 10–15 วินาทีให้ MySQL พร้อมรับการเชื่อมต่อ

**ตั้งค่า Environment Variables**

```bash
cp .env.example .env
```

ค่า default ใน `.env.example` ตั้งไว้ให้ตรงกับ `docker-compose.yml` อยู่แล้ว (user `root`, password `password`, database `c2c_crypto_exchange`) ถ้าใช้ Docker ตามขั้นตอนข้างบนไม่ต้องแก้อะไรเพิ่ม แต่ถ้าใช้ MySQL ของตัวเองให้แก้ `DATABASE_URL` ให้ตรงกับ user/password ที่มี:

```env
DATABASE_URL="mysql://root:password@localhost:3306/c2c_crypto_exchange"
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
JWT_EXPIRES_IN="7d"
PORT=3000
```

**สร้างตารางในฐานข้อมูล (migration)**

```bash
npx prisma migrate dev --name init
```

คำสั่งนี้จะสร้าง database, สร้างตารางทั้งหมด (`users`, `wallets`, `advertisements`, `orders`, `transactions`) และ generate Prisma Client ให้อัตโนมัติ

**ใส่ข้อมูลทดสอบ (seed)**

```bash
npm run seed
```

จะได้ user ทดสอบ 4 คน พร้อม wallet/ประกาศซื้อขาย/ประวัติธุรกรรมตัวอย่าง (รายละเอียดด้านล่าง)

**เริ่มรัน server**

```bash
npm run dev
```

เห็นข้อความ `Server running on http://localhost:3000` แปลว่าใช้ได้แล้ว ลองเช็คได้ที่ `http://localhost:3000/health`

### 3) รัน Frontend (เว็บหน้าบ้าน)

เปิด terminal ใหม่อีกอัน (ให้ backend รันค้างไว้ที่หน้าต่างเดิม อย่าปิด) แล้ว:

```bash
cd frontend
npm install
npm run dev
```

เปิดเบราว์เซอร์ไปที่ `http://localhost:5173` — ไม่ต้องตั้งค่าอะไรเพิ่ม เพราะ Vite ตั้ง proxy ส่งต่อ request `/api/*` ไปที่ backend `localhost:3000` ให้อัตโนมัติอยู่แล้ว (ถ้า backend ไม่ได้รันอยู่ หน้าเว็บจะขึ้น error ตอนโหลดข้อมูล)

### 4) ทดลองใช้งาน

ล็อกอินด้วยบัญชีที่ seed ไว้ให้ (รหัสผ่านเดียวกันหมด: `password123`):

| Email | Password |
|---|---|
| alice@example.com | password123 |
| bob@example.com | password123 |
| charlie@example.com | password123 |
| dana@example.com | password123 |

หรือกด Register สมัครบัญชีใหม่เองก็ได้ (จะได้ THB wallet ว่างมาให้อัตโนมัติ)

---

## รายละเอียดเล็กน้อยเพิ่มเติม

### ข้อมูลที่ seed ไว้ให้

- 4 users (alice, bob, charlie, dana) แต่ละคนมี wallet ครบ 6 สกุล: THB, USD, BTC, ETH, XRP, DOGE
- ประกาศซื้อ/ขายตัวอย่าง 4 รายการ (alice ขาย BTC, bob ขาย ETH, charlie รับซื้อ XRP, dana ขาย DOGE)
- Order ตัวอย่าง 3 รายการ (2 รายการสำเร็จแล้ว, 1 รายการรอโอนเงิน) พร้อมประวัติ transaction ที่เกี่ยวข้อง

### ER Diagram (ข้อ 1)

![ER Diagram](./docs/er-diagram.png)

([ไฟล์ PDF ต้นฉบับ](./docs/er-diagram.pdf))

5 ตารางหลัก: `users` → `wallets` (1 คนหลาย wallet แยกตามสกุลเงิน) → `advertisements` (ประกาศซื้อ/ขาย) → `orders` (เกิดเมื่อมีคนกดจับคู่กับประกาศ) → `transactions` (ledger บันทึกทุกการเคลื่อนไหวของเงิน ทั้งจากการเทรด, โอนภายในระบบ, โอนเข้า/ออกนอกระบบ)

```
USERS ──┬──< WALLETS ──< TRANSACTIONS
        ├──< ADVERTISEMENTS ──< ORDERS ──< TRANSACTIONS
        ├──< ORDERS (as buyer)
        └──< ORDERS (as seller)
```

### ฟีเจอร์หลักตามโจทย์

- [x] สร้างบัญชีผู้ใช้ (register/login ด้วย JWT, hash password ด้วย bcrypt)
- [x] ตั้งประกาศซื้อ-ขาย Cryptocurrency (BTC, ETH, XRP, DOGE) ด้วยเงิน Fiat (THB, USD)
- [x] จับคู่คำสั่งซื้อขายกับผู้ใช้อื่น (สร้าง Order จากประกาศ → ผู้ซื้อแจ้งโอนเงิน → ผู้ขายยืนยัน → ระบบปล่อยเหรียญอัตโนมัติ)
- [x] โอนเหรียญให้ผู้ใช้อื่นภายในระบบ (internal transfer)
- [x] โอนเหรียญออกไปนอกระบบ (external transfer ไปยัง address ภายนอก)
- [x] บันทึกการโอนเงินและซื้อ-ขายทุกรายการลง ledger (`transactions`)

### API หลักๆ (backend, prefix `/api`)

| Method | Path | คำอธิบาย |
|---|---|---|
| POST | `/auth/register`, `/auth/login` | สมัคร/เข้าสู่ระบบ |
| GET | `/wallets` | ดู wallet ทั้งหมดของตัวเอง |
| GET/POST | `/advertisements` | ดู/ลงประกาศซื้อขาย |
| POST | `/orders` | สร้าง order จากประกาศ |
| PUT | `/orders/:id/pay` `/orders/:id/confirm` `/orders/:id/cancel` | flow แจ้งโอนเงิน / ยืนยัน / ยกเลิก |
| GET/POST | `/transactions`, `/transactions/internal`, `/transactions/external` | ดูประวัติ / โอนภายใน / โอนออกนอกระบบ |

ทดสอบ endpoint ทั้งหมดได้ง่ายๆ ผ่านหน้าเว็บที่ `http://localhost:5173/tester` (มี API tester ในตัว ไม่ต้องเปิด Postman)

### หน้าเว็บที่มีให้ใช้ (frontend)

Marketplace (`/`) ดูและกดซื้อ/ขายจากประกาศ, Wallets (`/wallets`) ดูยอดเงิน, Orders (`/orders`) จัดการ order ฝั่งซื้อ/ขาย, Post Ad (`/ads/create`) ลงประกาศใหม่, API Tester (`/tester`) ยิง API ทดสอบได้ทุก endpoint

### Tech Stack

Backend: Node.js, TypeScript, Express, Prisma ORM, MySQL, JWT, bcrypt, Zod
Frontend: React 18, TypeScript, Vite, React Router, Axios

### Troubleshooting สั้นๆ

- **ต่อ MySQL ไม่ได้**: เช็คว่า `docker compose ps` เห็น container รันอยู่ (ใน `backend-test/`), รอให้ครบ ~15 วิหลัง `docker compose up -d`
- **`Table does not exist`**: ยังไม่ได้รัน `npx prisma migrate dev --name init`
- **Frontend ขึ้น error ตอนโหลดข้อมูล**: backend ยังไม่ได้รัน หรือรันคนละ port จาก 3000 (แก้ proxy ได้ที่ `frontend/vite.config.ts`)

เอกสารแบบละเอียดกว่านี้ (schema ทุกคอลัมน์, API request/response แบบเต็ม) มีอยู่ใน `backend-test/src/docs/` เผื่ออยากอ่านเพิ่ม แต่ทำตามขั้นตอนด้านบนของไฟล์นี้ก็รันโปรเจกต์ได้ครบแล้ว
