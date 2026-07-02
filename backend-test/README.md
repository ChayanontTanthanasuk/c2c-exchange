# C2C Crypto Exchange — Backend API

REST API สำหรับระบบแลกเปลี่ยน Cryptocurrency แบบ C2C (Customer-to-Customer) สร้างด้วย Node.js + TypeScript + Prisma + MySQL

## Tech Stack

- **Runtime**: Node.js + TypeScript
- **Framework**: Express.js
- **ORM**: Prisma
- **Database**: MySQL
- **Auth**: JWT (jsonwebtoken) + bcrypt
- **Validation**: Zod

---

## ขั้นตอนการ Run Project

### 1. ติดตั้ง Dependencies

```bash
npm install
```

### 2. เริ่ม MySQL ด้วย Docker (แนะนำ)

```bash
docker compose up -d
```

รอประมาณ 15 วินาทีให้ MySQL พร้อม แล้วไปขั้นตอนถัดไปได้เลย (ไม่ต้องสร้าง database เอง)

### 3. ตั้งค่า Environment Variables

```bash
cp .env.example .env
```

แก้ไขไฟล์ `.env` ให้ตรงกับ MySQL ของคุณ:

```env
DATABASE_URL="mysql://root:YOUR_PASSWORD@localhost:3306/c2c_crypto_exchange"
JWT_SECRET="your-super-secret-jwt-key"
JWT_EXPIRES_IN="7d"
PORT=3000
```

### 4. สร้างฐานข้อมูลและ Run Migration

```bash
npx prisma migrate dev --name init
```

คำสั่งนี้จะ:
- สร้าง database `c2c_crypto_exchange` (ถ้ายังไม่มี)
- สร้างตารางทั้งหมด (users, wallets, advertisements, orders, transactions)
- Generate Prisma Client

### 5. Seed ข้อมูลทดสอบ

```bash
npm run seed
```

จะสร้างข้อมูลตัวอย่าง:
- **4 Users**: alice, bob, charlie, dana (password: `password123`)
- **Wallets** สกุลเงิน: THB, USD, BTC, ETH, XRP, DOGE ต่อ user
- **4 Advertisements**: ประกาศซื้อขาย
- **3 Orders**: 2 SUCCESS + 1 PENDING_PAYMENT
- **Transaction history**

### 6. เริ่มต้น Development Server

```bash
npm run dev
```

Server จะรันที่ `http://localhost:3000`

---

## API Endpoints

### Health Check
```
GET /health
```

### Auth
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/auth/register` | สมัครสมาชิก | - |
| POST | `/api/auth/login` | เข้าสู่ระบบ รับ JWT token | - |
| GET | `/api/auth/me` | ดูข้อมูลตัวเอง + wallets | ✅ |

### Wallets
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/wallets` | ดูกระเป๋าเงินทั้งหมด | ✅ |
| POST | `/api/wallets` | สร้างกระเป๋าสกุลเงินใหม่ | ✅ |
| GET | `/api/wallets/:id/transactions` | ดูประวัติธุรกรรมของกระเป๋า | ✅ |

### Advertisements
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/advertisements` | ดูรายการโพสต์ (filter: `?type=SELL&crypto=BTC&fiat=THB`) | - |
| POST | `/api/advertisements` | ลงโพสต์ซื้อ/ขาย | ✅ |
| PUT | `/api/advertisements/:id/cancel` | ยกเลิกโพสต์ | ✅ |

### Orders
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/orders` | ดู orders ของตัวเอง (buy + sell) | ✅ |
| POST | `/api/orders` | สร้าง order จากโพสต์ประกาศ | ✅ |
| PUT | `/api/orders/:id/pay` | ผู้ซื้อแจ้งโอนเงินแล้ว | ✅ |
| PUT | `/api/orders/:id/confirm` | ผู้ขายยืนยันรับเงิน → โอน Crypto อัตโนมัติ | ✅ |
| PUT | `/api/orders/:id/cancel` | ยกเลิก order | ✅ |

### Transactions
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/transactions` | ดูประวัติธุรกรรมทั้งหมด | ✅ |
| POST | `/api/transactions/internal` | โอนเหรียญให้ user คนอื่นในระบบ | ✅ |
| POST | `/api/transactions/external` | โอนเหรียญออกนอกระบบ (blockchain) | ✅ |

---

## ตัวอย่างการใช้งาน (Flow หลัก)

### 1. Register และ Login

```bash
# Register
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"password123"}'

# Login → copy token จาก response
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"password123"}'
```

### 2. ลงโพสต์ขาย BTC

```bash
curl -X POST http://localhost:3000/api/advertisements \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "type":"SELL",
    "cryptoCurrency":"BTC",
    "fiatCurrency":"THB",
    "pricePerUnit":2100000,
    "totalAmount":0.5,
    "minLimit":10000,
    "maxLimit":500000,
    "termsInstruction":"โอนผ่านพร้อมเพย์เท่านั้น"
  }'
```

### 3. สร้าง Order ซื้อ BTC

```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Authorization: Bearer BUYER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"adId":1,"cryptoAmount":0.1}'
```

### 4. ผู้ซื้อแจ้งโอนเงิน → ผู้ขายยืนยัน

```bash
# Buyer: mark as paid
curl -X PUT http://localhost:3000/api/orders/1/pay \
  -H "Authorization: Bearer BUYER_TOKEN"

# Seller: confirm receipt → system transfers crypto automatically
curl -X PUT http://localhost:3000/api/orders/1/confirm \
  -H "Authorization: Bearer SELLER_TOKEN"
```

---

## Database Schema (ER Summary)

```
USERS ──┬──< WALLETS ──< TRANSACTIONS
        ├──< ADVERTISEMENTS ──< ORDERS ──< TRANSACTIONS
        ├──< ORDERS (as buyer)
        └──< ORDERS (as seller)
```

ดูรายละเอียดเต็มได้ที่ [src/docs/DATABASE_DESIGN.md](./src/docs/DATABASE_DESIGN.md)

---

## Scripts

```bash
npm run dev           # Start development server (hot reload)
npm run build         # Compile TypeScript → dist/
npm start             # Run compiled production build
npm run seed          # Seed test data
npm run prisma:migrate    # Run database migrations
npm run prisma:generate   # Regenerate Prisma client
npm run prisma:studio     # Open Prisma Studio (DB GUI)
```
