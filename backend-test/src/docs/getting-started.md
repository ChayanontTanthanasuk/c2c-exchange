# Getting Started — C2C Crypto Exchange API

## สิ่งที่ต้องติดตั้งก่อน (Prerequisites)

| เครื่องมือ | เวอร์ชันขั้นต่ำ | ดาวน์โหลด |
|------------|--------------|-----------|
| Node.js | 18.x ขึ้นไป | https://nodejs.org |
| MySQL | 8.0 ขึ้นไป | https://dev.mysql.com/downloads/ |
| npm | มากับ Node.js | — |

ตรวจสอบเวอร์ชันที่ติดตั้งอยู่:

```bash
node -v
npm -v
mysql --version
```

---

## ขั้นตอนที่ 1 — เริ่ม MySQL ด้วย Docker (แนะนำ)

ไม่ต้องติดตั้ง MySQL เอง ใช้ Docker แทนได้เลย:

```bash
docker compose up -d
```

คำสั่งนี้จะดึง image `mysql:8.0` และสร้าง database `c2c_crypto_exchange` ให้อัตโนมัติ
รอประมาณ 10–15 วินาทีให้ MySQL พร้อม

ตรวจสอบว่า container ทำงาน:
```bash
docker compose ps
```

หยุด / ลบ container:
```bash
docker compose stop      # หยุดชั่วคราว (ข้อมูลยังอยู่)
docker compose down      # หยุดและลบ container (ข้อมูลยังอยู่ใน volume)
docker compose down -v   # หยุดและลบทุกอย่างรวม volume
```

---

## ขั้นตอนที่ 2 — Clone และติดตั้ง Dependencies

```bash
git clone <repository-url>
cd backend-test
npm install
```

---

## ขั้นตอนที่ 3 — ตั้งค่า Environment Variables

```bash
cp .env.example .env
```

เปิดไฟล์ `.env` และแก้ไขค่าต่างๆ:

```env
# MySQL connection string
# รูปแบบ: mysql://USER:PASSWORD@HOST:PORT/DATABASE_NAME
DATABASE_URL="mysql://root:your_password@localhost:3306/c2c_crypto_exchange"

# JWT Secret — เปลี่ยนเป็น string ที่ซับซ้อนก่อน deploy จริง
JWT_SECRET="your-super-secret-jwt-key-change-this"

# อายุของ token (7d = 7 วัน, 24h = 24 ชั่วโมง)
JWT_EXPIRES_IN="7d"

# Port ที่ server จะรัน
PORT=3000

NODE_ENV=development
```

### สร้าง MySQL Database

ล็อกอิน MySQL แล้วสร้าง database:

```sql
mysql -u root -p

CREATE DATABASE c2c_crypto_exchange CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
EXIT;
```

---

## ขั้นตอนที่ 4 — Run Database Migration

```bash
npx prisma migrate dev --name init
```

คำสั่งนี้จะ:
1. เชื่อมต่อ MySQL ตาม `DATABASE_URL` ใน `.env`
2. สร้างตาราง `users`, `wallets`, `advertisements`, `orders`, `transactions`
3. Generate Prisma Client (TypeScript types)

ถ้าสำเร็จจะเห็น output ประมาณ:

```
✔ Generated Prisma Client
The following migration(s) have been applied:

migrations/
  └─ 20260701_init/
    └─ migration.sql
```

---

## ขั้นตอนที่ 5 — Seed ข้อมูลทดสอบ

```bash
npm run seed
```

จะสร้างข้อมูลตัวอย่างใน database:

| ข้อมูล | รายละเอียด |
|--------|-----------|
| Users | alice, bob, charlie, dana |
| Password ทุกคน | `password123` |
| Wallets | THB, USD, BTC, ETH, XRP, DOGE ต่อ user |
| Advertisements | 3 SELL + 1 BUY |
| Orders | 2 SUCCESS + 1 PENDING_PAYMENT |

---

## ขั้นตอนที่ 6 — เริ่มต้น Server

### Development Mode (แนะนำ — มี hot reload)

```bash
npm run dev
```

### Production Mode

```bash
npm run build
npm start
```

เมื่อ server รันสำเร็จจะเห็น:

```
Server running on http://localhost:3000
Environment: development
```

ทดสอบว่า server ทำงาน:

```bash
curl http://localhost:3000/health
# Response: {"status":"ok","timestamp":"2026-07-01T12:00:00.000Z"}
```

---

## โครงสร้างโปรเจกต์

```
backend-test/
├── prisma/
│   ├── schema.prisma          ← Database schema (5 models)
│   └── seed.ts                ← Script สร้างข้อมูลทดสอบ
├── src/
│   ├── app.ts                 ← Express app + middleware setup
│   ├── server.ts              ← HTTP server entry point
│   ├── config/
│   │   └── env.ts             ← อ่านค่า environment variables
│   ├── middleware/
│   │   ├── auth.middleware.ts      ← ตรวจสอบ JWT token
│   │   └── validate.middleware.ts  ← Validate request body ด้วย Zod
│   ├── models/                ← Prisma query helpers (relationship methods)
│   │   ├── prisma.ts               ← Prisma Client instance
│   │   ├── user.model.ts           ← findWithWallets, findWithAdvertisements
│   │   ├── wallet.model.ts         ← findWithTransactions
│   │   ├── advertisement.model.ts  ← findActiveList, findWithOrders
│   │   ├── order.model.ts          ← findWithDetails, findByBuyer
│   │   └── transaction.model.ts    ← findByUser, findByWallet
│   ├── services/              ← Business logic
│   │   ├── wallet.service.ts       ← lock/unlock funds สำหรับโพสต์ SELL
│   │   ├── order.service.ts        ← settleOrder (atomic crypto transfer)
│   │   └── transaction.service.ts  ← internal/external transfer
│   ├── controllers/           ← Request handlers
│   │   ├── auth.controller.ts
│   │   ├── wallet.controller.ts
│   │   ├── advertisement.controller.ts
│   │   ├── order.controller.ts
│   │   └── transaction.controller.ts
│   ├── routes/                ← Route definitions
│   │   ├── index.ts                ← Mount routes ทั้งหมด
│   │   ├── auth.routes.ts
│   │   ├── wallet.routes.ts
│   │   ├── advertisement.routes.ts
│   │   ├── order.routes.ts
│   │   └── transaction.routes.ts
│   └── docs/                  ← เอกสารนี้
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

---

## Database Schema (ER Overview)

```
USERS (1) ──────< WALLETS (N)
  │                   │
  │                   └──< TRANSACTIONS (N)
  │
  ├──< ADVERTISEMENTS (N)
  │         │
  │         └──< ORDERS (N) >──┐
  │                   │        │
  ├──< ORDERS as buyer          └──< TRANSACTIONS (N)
  └──< ORDERS as seller
```

### ตารางและหน้าที่

| ตาราง | หน้าที่ |
|-------|---------|
| `users` | บัญชีผู้ใช้ (auth) |
| `wallets` | ยอดเงินแยกตามสกุลเงินต่อ user |
| `advertisements` | โพสต์ประกาศซื้อ/ขาย Crypto |
| `orders` | รายการที่เกิดเมื่อมีคนกดซื้อ/ขายจากโพสต์ |
| `transactions` | Ledger บันทึกทุกความเคลื่อนไหวของเงิน |

---

## NPM Scripts ทั้งหมด

```bash
npm run dev              # เริ่ม dev server พร้อม hot reload
npm run build            # Compile TypeScript → dist/
npm start                # รัน production build
npm run seed             # ใส่ข้อมูลทดสอบ
npm run prisma:migrate   # รัน database migration
npm run prisma:generate  # Regenerate Prisma Client
npm run prisma:studio    # เปิด GUI จัดการ database ที่ port 5555
```

---

## Troubleshooting

### `Can't connect to MySQL server`
ตรวจสอบว่า MySQL service รันอยู่:
```bash
# Windows
net start MySQL80

# macOS / Linux
sudo service mysql start
```

### `Access denied for user`
ตรวจสอบ username/password ใน `DATABASE_URL` และให้สิทธิ์ user:
```sql
GRANT ALL PRIVILEGES ON c2c_crypto_exchange.* TO 'root'@'localhost';
FLUSH PRIVILEGES;
```

### `Table does not exist`
Migration ยังไม่ได้รัน:
```bash
npx prisma migrate dev --name init
```

### TypeScript error หลัง `npm install`
```bash
npx prisma generate
```
