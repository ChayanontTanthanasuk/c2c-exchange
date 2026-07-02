# API Reference — C2C Crypto Exchange

Base URL: `http://localhost:3000/api`

## Authentication

Routes ที่ต้องการ auth จะต้องส่ง JWT token ใน header:

```
Authorization: Bearer <token>
```

Token ได้มาจาก endpoint `/api/auth/login` หรือ `/api/auth/register`

---

## Health Check

```
GET /health
```

**Response**
```json
{
  "status": "ok",
  "timestamp": "2026-07-01T12:00:00.000Z"
}
```

---

## Auth

### POST `/api/auth/register` — สมัครสมาชิก

**Request Body**
```json
{
  "username": "alice",
  "email": "alice@example.com",
  "password": "password123"
}
```

| Field | Type | Rule |
|-------|------|------|
| username | string | 2–100 ตัวอักษร |
| email | string | รูปแบบ email ถูกต้อง, ไม่ซ้ำในระบบ |
| password | string | 8–100 ตัวอักษร |

**Response 201**
```json
{
  "message": "Registration successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "username": "alice",
    "email": "alice@example.com"
  }
}
```

ระบบจะสร้าง Wallet สกุล THB ให้อัตโนมัติเมื่อสมัครสมาชิก

---

### POST `/api/auth/login` — เข้าสู่ระบบ

**Request Body**
```json
{
  "email": "alice@example.com",
  "password": "password123"
}
```

**Response 200**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "username": "alice",
    "email": "alice@example.com"
  }
}
```

---

### GET `/api/auth/me` — ดูข้อมูลตัวเอง `[Auth]`

**Response 200**
```json
{
  "id": 1,
  "username": "alice",
  "email": "alice@example.com",
  "createdAt": "2026-07-01T12:00:00.000Z",
  "updatedAt": "2026-07-01T12:00:00.000Z",
  "wallets": [
    {
      "id": 1,
      "currencyCode": "BTC",
      "balance": "2.50000000",
      "frozenBalance": "0.30000000"
    },
    {
      "id": 2,
      "currencyCode": "THB",
      "balance": "500000.00000000",
      "frozenBalance": "0.00000000"
    }
  ]
}
```

---

## Wallets

### GET `/api/wallets` — ดูกระเป๋าเงินทั้งหมด `[Auth]`

**Response 200**
```json
[
  {
    "id": 1,
    "userId": 1,
    "currencyCode": "BTC",
    "balance": "2.50000000",
    "frozenBalance": "0.30000000",
    "createdAt": "2026-07-01T12:00:00.000Z",
    "updatedAt": "2026-07-01T12:00:00.000Z"
  },
  {
    "id": 2,
    "userId": 1,
    "currencyCode": "THB",
    "balance": "500000.00000000",
    "frozenBalance": "0.00000000",
    "createdAt": "2026-07-01T12:00:00.000Z",
    "updatedAt": "2026-07-01T12:00:00.000Z"
  }
]
```

---

### POST `/api/wallets` — สร้างกระเป๋าสกุลเงินใหม่ `[Auth]`

**Request Body**
```json
{
  "currencyCode": "ETH"
}
```

`currencyCode` รองรับ: `THB`, `USD`, `BTC`, `ETH`, `XRP`, `DOGE`

**Response 201**
```json
{
  "id": 5,
  "userId": 1,
  "currencyCode": "ETH",
  "balance": "0.00000000",
  "frozenBalance": "0.00000000",
  "createdAt": "2026-07-01T12:00:00.000Z",
  "updatedAt": "2026-07-01T12:00:00.000Z"
}
```

---

### GET `/api/wallets/:id/transactions` — ดูประวัติธุรกรรมของกระเป๋า `[Auth]`

**Response 200**
```json
{
  "id": 1,
  "userId": 1,
  "currencyCode": "BTC",
  "balance": "2.50000000",
  "frozenBalance": "0.30000000",
  "transactions": [
    {
      "id": 10,
      "type": "C2C_TRADE",
      "amount": "0.30000000",
      "currencyCode": "BTC",
      "status": "SUCCESS",
      "createdAt": "2026-07-01T10:00:00.000Z"
    }
  ]
}
```

---

## Advertisements

### GET `/api/advertisements` — รายการโพสต์ประกาศ

Query parameters (ไม่บังคับ):

| Parameter | ค่าที่รองรับ | ตัวอย่าง |
|-----------|------------|---------|
| `type` | `BUY`, `SELL` | `?type=SELL` |
| `crypto` | `BTC`, `ETH`, `XRP`, `DOGE` | `?crypto=BTC` |
| `fiat` | `THB`, `USD` | `?fiat=THB` |

ตัวอย่าง filter หลายตัว:
```
GET /api/advertisements?type=SELL&crypto=BTC&fiat=THB
```

**Response 200**
```json
[
  {
    "id": 1,
    "type": "SELL",
    "cryptoCurrency": "BTC",
    "fiatCurrency": "THB",
    "pricePerUnit": "2100000.00",
    "totalAmount": "1.00000000",
    "availableAmount": "0.70000000",
    "minLimit": "10000.00",
    "maxLimit": "500000.00",
    "status": "ACTIVE",
    "termsInstruction": "โอนผ่านพร้อมเพย์เท่านั้น",
    "createdAt": "2026-07-01T10:00:00.000Z",
    "user": {
      "id": 1,
      "username": "alice"
    }
  }
]
```

---

### POST `/api/advertisements` — ลงโพสต์ประกาศ `[Auth]`

**Request Body**
```json
{
  "type": "SELL",
  "cryptoCurrency": "BTC",
  "fiatCurrency": "THB",
  "pricePerUnit": 2100000,
  "totalAmount": 0.5,
  "minLimit": 10000,
  "maxLimit": 500000,
  "termsInstruction": "โอนผ่านพร้อมเพย์เท่านั้น"
}
```

| Field | Type | Rule |
|-------|------|------|
| type | `BUY` \| `SELL` | — |
| cryptoCurrency | string | `BTC`, `ETH`, `XRP`, `DOGE` |
| fiatCurrency | string | `THB`, `USD` |
| pricePerUnit | number | > 0 |
| totalAmount | number | > 0 |
| minLimit | number | > 0, ≤ maxLimit |
| maxLimit | number | > 0 |
| termsInstruction | string | optional, ≤ 2000 ตัวอักษร |

**หมายเหตุ:** หากตั้ง `type: "SELL"` ระบบจะล็อก `totalAmount` จาก wallet อัตโนมัติ (ย้ายจาก `balance` → `frozenBalance`)

**Response 201**
```json
{
  "id": 5,
  "userId": 1,
  "type": "SELL",
  "cryptoCurrency": "BTC",
  "fiatCurrency": "THB",
  "pricePerUnit": "2100000.00",
  "totalAmount": "0.50000000",
  "availableAmount": "0.50000000",
  "minLimit": "10000.00",
  "maxLimit": "500000.00",
  "status": "ACTIVE",
  "createdAt": "2026-07-01T12:00:00.000Z"
}
```

---

### PUT `/api/advertisements/:id/cancel` — ยกเลิกโพสต์ `[Auth, Owner]`

ยกเลิกได้เฉพาะโพสต์ที่ `status = ACTIVE` และเป็นเจ้าของโพสต์เท่านั้น

หากเป็นโพสต์ SELL ระบบจะคืน `availableAmount` ที่ยังเหลืออยู่กลับสู่ `balance` ของ wallet

**Response 200**
```json
{
  "id": 5,
  "status": "CANCELLED",
  "updatedAt": "2026-07-01T12:30:00.000Z"
}
```

---

## Orders

### GET `/api/orders` — ดู Orders ของตัวเอง `[Auth]`

**Response 200**
```json
{
  "buyOrders": [
    {
      "id": 3,
      "adId": 1,
      "cryptoAmount": "0.10000000",
      "fiatAmount": "210000.00",
      "status": "SUCCESS",
      "advertisement": {
        "cryptoCurrency": "BTC",
        "fiatCurrency": "THB"
      },
      "seller": {
        "id": 1,
        "username": "alice"
      }
    }
  ],
  "sellOrders": [
    {
      "id": 1,
      "adId": 2,
      "cryptoAmount": "2.00000000",
      "fiatAmount": "190000.00",
      "status": "SUCCESS",
      "advertisement": {
        "cryptoCurrency": "ETH",
        "fiatCurrency": "THB"
      },
      "buyer": {
        "id": 3,
        "username": "charlie"
      }
    }
  ]
}
```

---

### POST `/api/orders` — สร้าง Order จากโพสต์ `[Auth]`

**Request Body**
```json
{
  "adId": 1,
  "cryptoAmount": 0.1
}
```

| Field | Type | Rule |
|-------|------|------|
| adId | number | ID ของโพสต์ที่ต้องการซื้อ/ขาย |
| cryptoAmount | number | > 0, ≤ availableAmount ของโพสต์ |

**Validation ที่ระบบตรวจ:**
- โพสต์ต้องมี `status = ACTIVE`
- ไม่สามารถสร้าง order กับโพสต์ของตัวเองได้
- `fiatAmount` (= cryptoAmount × pricePerUnit) ต้องอยู่ในช่วง `[minLimit, maxLimit]`

**Response 201**
```json
{
  "id": 4,
  "adId": 1,
  "buyerId": 2,
  "sellerId": 1,
  "cryptoAmount": "0.10000000",
  "fiatAmount": "210000.00",
  "status": "PENDING_PAYMENT",
  "createdAt": "2026-07-01T12:00:00.000Z"
}
```

---

### PUT `/api/orders/:id/pay` — ผู้ซื้อแจ้งโอนเงินแล้ว `[Auth, Buyer]`

เปลี่ยน status จาก `PENDING_PAYMENT` → `PAID`

**Response 200**
```json
{
  "id": 4,
  "status": "PAID",
  "updatedAt": "2026-07-01T12:05:00.000Z"
}
```

---

### PUT `/api/orders/:id/confirm` — ผู้ขายยืนยันรับเงิน `[Auth, Seller]`

เปลี่ยน status `PAID` → `SUCCESS` และโอน Crypto ให้ผู้ซื้ออัตโนมัติ

ระบบจะทำ atomic transaction:
1. หัก `frozenBalance` ของผู้ขาย
2. เพิ่ม `balance` ของผู้ซื้อ
3. อัปเดต `availableAmount` ของโพสต์
4. สร้าง Transaction ledger ทั้ง 2 ฝั่ง

**Response 200**
```json
{
  "id": 4,
  "status": "SUCCESS",
  "updatedAt": "2026-07-01T12:10:00.000Z"
}
```

---

### PUT `/api/orders/:id/cancel` — ยกเลิก Order `[Auth]`

ยกเลิกได้เฉพาะ status `PENDING_PAYMENT` หรือ `PAID` และต้องเป็น buyer หรือ seller ของ order นั้น

**Response 200**
```json
{
  "id": 4,
  "status": "CANCELLED",
  "updatedAt": "2026-07-01T12:15:00.000Z"
}
```

---

## Transactions

### GET `/api/transactions` — ดูประวัติธุรกรรมทั้งหมด `[Auth]`

**Response 200**
```json
[
  {
    "id": 1,
    "type": "C2C_TRADE",
    "amount": "0.30000000",
    "currencyCode": "BTC",
    "status": "SUCCESS",
    "relatedUser": {
      "id": 2,
      "username": "bob"
    },
    "order": {
      "id": 1
    },
    "wallet": {
      "currencyCode": "BTC"
    },
    "createdAt": "2026-07-01T10:00:00.000Z"
  },
  {
    "id": 2,
    "type": "INTERNAL_TRANSFER",
    "amount": "-1000.00000000",
    "currencyCode": "XRP",
    "status": "SUCCESS",
    "relatedUser": {
      "id": 2,
      "username": "bob"
    },
    "createdAt": "2026-07-01T11:00:00.000Z"
  }
]
```

**หมายเหตุ:** amount ที่เป็น **ลบ** = เงินออก, amount ที่เป็น **บวก** = เงินเข้า

---

### POST `/api/transactions/internal` — โอนเหรียญให้ User ในระบบ `[Auth]`

**Request Body**
```json
{
  "toUserId": 2,
  "currencyCode": "XRP",
  "amount": 500
}
```

| Field | Type | Rule |
|-------|------|------|
| toUserId | number | ต้องเป็น user ID ที่มีในระบบ, ห้ามโอนให้ตัวเอง |
| currencyCode | string | สกุลเงินที่ต้องการโอน |
| amount | number | > 0, ไม่เกิน balance ที่มีใน wallet |

ถ้าผู้รับยังไม่มี wallet สกุลนั้น ระบบจะสร้างให้อัตโนมัติ

**Response 201** — Transaction record ของผู้รับ
```json
{
  "id": 15,
  "userId": 2,
  "type": "INTERNAL_TRANSFER",
  "amount": "500.00000000",
  "currencyCode": "XRP",
  "status": "SUCCESS",
  "createdAt": "2026-07-01T13:00:00.000Z"
}
```

---

### POST `/api/transactions/external` — โอนออกนอกระบบ (Blockchain) `[Auth]`

**Request Body**
```json
{
  "currencyCode": "BTC",
  "amount": 0.01,
  "externalAddress": "1A1zP1eP5QGefi2DMPTfTL5SLmv7Divf Na"
}
```

| Field | Type | Rule |
|-------|------|------|
| currencyCode | string | สกุลเงินที่ต้องการโอน |
| amount | number | > 0, ไม่เกิน balance ที่มี |
| externalAddress | string | Blockchain wallet address, 10–255 ตัวอักษร |

**Response 201** — status จะเป็น `PENDING` รอ blockchain confirm
```json
{
  "id": 16,
  "type": "EXTERNAL_TRANSFER_OUT",
  "amount": "-0.01000000",
  "currencyCode": "BTC",
  "externalAddress": "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa",
  "status": "PENDING",
  "metadata": {
    "note": "Awaiting blockchain confirmation"
  },
  "createdAt": "2026-07-01T13:05:00.000Z"
}
```

---

## Error Responses

ทุก endpoint ที่เกิด error จะตอบในรูปแบบ:

```json
{
  "error": "ข้อความอธิบาย error"
}
```

Validation error (400):
```json
{
  "error": "Validation failed",
  "details": [
    { "field": "email", "message": "Invalid email" },
    { "field": "password", "message": "Too short" }
  ]
}
```

### HTTP Status Codes

| Code | ความหมาย |
|------|----------|
| 200 | สำเร็จ |
| 201 | สร้างข้อมูลใหม่สำเร็จ |
| 400 | Request ไม่ถูกต้อง (validation / business logic) |
| 401 | ไม่มี token หรือ token หมดอายุ |
| 403 | ไม่มีสิทธิ์ (ไม่ใช่เจ้าของ) |
| 404 | ไม่พบข้อมูล |
| 409 | ข้อมูลซ้ำ (email/wallet) |

---

## Transaction Types

| Type | ความหมาย |
|------|----------|
| `C2C_TRADE` | ซื้อขายผ่านระบบ C2C สำเร็จ |
| `INTERNAL_TRANSFER` | โอนเหรียญระหว่าง user ในระบบ |
| `EXTERNAL_TRANSFER_OUT` | ถอนเหรียญออกไปยัง blockchain |
| `EXTERNAL_TRANSFER_IN` | ฝากเหรียญเข้าจาก blockchain |

## Order Status Flow

```
PENDING_PAYMENT
      │
      │ (buyer กด /pay)
      ▼
    PAID
      │
      │ (seller กด /confirm)
      ▼
   SUCCESS

PENDING_PAYMENT / PAID ──→ CANCELLED  (buyer หรือ seller กด /cancel)
```
