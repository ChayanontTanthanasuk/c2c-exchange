import { PrismaClient, AdType, OrderStatus } from '@prisma/client';
import bcrypt from 'bcrypt';
import { Decimal } from '@prisma/client/runtime/library';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  await prisma.$transaction([
    prisma.transaction.deleteMany(),
    prisma.order.deleteMany(),
    prisma.advertisement.deleteMany(),
    prisma.wallet.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  // ─── Users ────────────────────────────────────────────────────────────
  const password = await bcrypt.hash('password123', 12);

  const [alice, bob, charlie, dana] = await Promise.all([
    prisma.user.create({ data: { username: 'alice', email: 'alice@example.com', passwordHash: password } }),
    prisma.user.create({ data: { username: 'bob', email: 'bob@example.com', passwordHash: password } }),
    prisma.user.create({ data: { username: 'charlie', email: 'charlie@example.com', passwordHash: password } }),
    prisma.user.create({ data: { username: 'dana', email: 'dana@example.com', passwordHash: password } }),
  ]);

  console.log('Created users: alice, bob, charlie, dana');

  // ─── Wallets ──────────────────────────────────────────────────────────
  const currencies = ['THB', 'USD', 'BTC', 'ETH', 'XRP', 'DOGE'];
  const seedBalances: Record<string, number> = {
    THB: 500000,
    USD: 15000,
    BTC: 2.5,
    ETH: 20,
    XRP: 5000,
    DOGE: 100000,
  };

  const users = [alice, bob, charlie, dana];
  for (const user of users) {
    for (const currency of currencies) {
      await prisma.wallet.create({
        data: {
          userId: user.id,
          currencyCode: currency,
          balance: seedBalances[currency],
          frozenBalance: 0,
        },
      });
    }
  }

  console.log('Created wallets for all users');

  // ─── Advertisements ───────────────────────────────────────────────────
  // alice sells BTC
  const ad1 = await prisma.advertisement.create({
    data: {
      userId: alice.id,
      type: AdType.SELL,
      cryptoCurrency: 'BTC',
      fiatCurrency: 'THB',
      pricePerUnit: 2100000,
      totalAmount: 1,
      availableAmount: 0.7,
      minLimit: 10000,
      maxLimit: 500000,
      status: 'ACTIVE',
      termsInstruction: 'โอนผ่านพร้อมเพย์เท่านั้น',
    },
  });

  // Lock alice's BTC (availableAmount locked as frozen)
  await prisma.wallet.updateMany({
    where: { userId: alice.id, currencyCode: 'BTC' },
    data: { balance: { decrement: 1 }, frozenBalance: 0.7 },
  });

  // bob sells ETH
  const ad2 = await prisma.advertisement.create({
    data: {
      userId: bob.id,
      type: AdType.SELL,
      cryptoCurrency: 'ETH',
      fiatCurrency: 'THB',
      pricePerUnit: 95000,
      totalAmount: 5,
      availableAmount: 5,
      minLimit: 5000,
      maxLimit: 200000,
      status: 'ACTIVE',
      termsInstruction: 'รอยืนยัน 15 นาทีหลังโอนเงิน',
    },
  });

  await prisma.wallet.updateMany({
    where: { userId: bob.id, currencyCode: 'ETH' },
    data: { balance: { decrement: 5 }, frozenBalance: 5 },
  });

  // charlie buys XRP
  const ad3 = await prisma.advertisement.create({
    data: {
      userId: charlie.id,
      type: AdType.BUY,
      cryptoCurrency: 'XRP',
      fiatCurrency: 'THB',
      pricePerUnit: 25,
      totalAmount: 10000,
      availableAmount: 10000,
      minLimit: 500,
      maxLimit: 50000,
      status: 'ACTIVE',
    },
  });

  // dana sells DOGE
  const ad4 = await prisma.advertisement.create({
    data: {
      userId: dana.id,
      type: AdType.SELL,
      cryptoCurrency: 'DOGE',
      fiatCurrency: 'USD',
      pricePerUnit: 0.12,
      totalAmount: 50000,
      availableAmount: 50000,
      minLimit: 10,
      maxLimit: 1000,
      status: 'ACTIVE',
    },
  });

  await prisma.wallet.updateMany({
    where: { userId: dana.id, currencyCode: 'DOGE' },
    data: { balance: { decrement: 50000 }, frozenBalance: 50000 },
  });

  console.log('Created advertisements');

  // ─── Orders & Transactions ────────────────────────────────────────────

  // Order 1: bob buys 0.3 BTC from alice — SUCCESS
  const order1FiatAmount = 0.3 * 2100000; // 630,000 THB
  const order1 = await prisma.order.create({
    data: {
      adId: ad1.id,
      buyerId: bob.id,
      sellerId: alice.id,
      cryptoAmount: 0.3,
      fiatAmount: order1FiatAmount,
      status: OrderStatus.SUCCESS,
    },
  });

  // Update wallets for order1
  const aliceBtcWallet = await prisma.wallet.findUnique({
    where: { userId_currencyCode: { userId: alice.id, currencyCode: 'BTC' } },
  });
  const bobBtcWallet = await prisma.wallet.findUnique({
    where: { userId_currencyCode: { userId: bob.id, currencyCode: 'BTC' } },
  });

  await prisma.wallet.update({
    where: { id: aliceBtcWallet!.id },
    data: { frozenBalance: { decrement: 0.3 } },
  });
  await prisma.wallet.update({
    where: { id: bobBtcWallet!.id },
    data: { balance: { increment: 0.3 } },
  });

  // Update ad1 available amount
  await prisma.advertisement.update({
    where: { id: ad1.id },
    data: { availableAmount: { decrement: 0.3 } },
  });

  // Ledger entries for order1
  await prisma.transaction.createMany({
    data: [
      {
        userId: alice.id,
        walletId: aliceBtcWallet!.id,
        type: 'C2C_TRADE',
        amount: -0.3,
        currencyCode: 'BTC',
        relatedUserId: bob.id,
        orderId: order1.id,
        status: 'SUCCESS',
      },
      {
        userId: bob.id,
        walletId: bobBtcWallet!.id,
        type: 'C2C_TRADE',
        amount: 0.3,
        currencyCode: 'BTC',
        relatedUserId: alice.id,
        orderId: order1.id,
        status: 'SUCCESS',
      },
    ],
  });

  // Order 2: charlie buys 2 ETH from bob — SUCCESS
  const order2FiatAmount = 2 * 95000; // 190,000 THB
  const order2 = await prisma.order.create({
    data: {
      adId: ad2.id,
      buyerId: charlie.id,
      sellerId: bob.id,
      cryptoAmount: 2,
      fiatAmount: order2FiatAmount,
      status: OrderStatus.SUCCESS,
    },
  });

  const bobEthWallet = await prisma.wallet.findUnique({
    where: { userId_currencyCode: { userId: bob.id, currencyCode: 'ETH' } },
  });
  let charlieEthWallet = await prisma.wallet.findUnique({
    where: { userId_currencyCode: { userId: charlie.id, currencyCode: 'ETH' } },
  });

  await prisma.wallet.update({
    where: { id: bobEthWallet!.id },
    data: { frozenBalance: { decrement: 2 } },
  });
  await prisma.wallet.update({
    where: { id: charlieEthWallet!.id },
    data: { balance: { increment: 2 } },
  });
  await prisma.advertisement.update({
    where: { id: ad2.id },
    data: { availableAmount: { decrement: 2 } },
  });

  await prisma.transaction.createMany({
    data: [
      {
        userId: bob.id,
        walletId: bobEthWallet!.id,
        type: 'C2C_TRADE',
        amount: -2,
        currencyCode: 'ETH',
        relatedUserId: charlie.id,
        orderId: order2.id,
        status: 'SUCCESS',
      },
      {
        userId: charlie.id,
        walletId: charlieEthWallet!.id,
        type: 'C2C_TRADE',
        amount: 2,
        currencyCode: 'ETH',
        relatedUserId: bob.id,
        orderId: order2.id,
        status: 'SUCCESS',
      },
    ],
  });

  // Order 3: dana buys 0.2 BTC from alice — PENDING_PAYMENT
  await prisma.order.create({
    data: {
      adId: ad1.id,
      buyerId: dana.id,
      sellerId: alice.id,
      cryptoAmount: 0.2,
      fiatAmount: 0.2 * 2100000,
      status: OrderStatus.PENDING_PAYMENT,
    },
  });

  // Internal transfer: alice sends 1000 XRP to bob
  const aliceXrpWallet = await prisma.wallet.findUnique({
    where: { userId_currencyCode: { userId: alice.id, currencyCode: 'XRP' } },
  });
  const bobXrpWallet = await prisma.wallet.findUnique({
    where: { userId_currencyCode: { userId: bob.id, currencyCode: 'XRP' } },
  });

  await prisma.wallet.update({ where: { id: aliceXrpWallet!.id }, data: { balance: { decrement: 1000 } } });
  await prisma.wallet.update({ where: { id: bobXrpWallet!.id }, data: { balance: { increment: 1000 } } });

  await prisma.transaction.createMany({
    data: [
      {
        userId: alice.id,
        walletId: aliceXrpWallet!.id,
        type: 'INTERNAL_TRANSFER',
        amount: -1000,
        currencyCode: 'XRP',
        relatedUserId: bob.id,
        status: 'SUCCESS',
      },
      {
        userId: bob.id,
        walletId: bobXrpWallet!.id,
        type: 'INTERNAL_TRANSFER',
        amount: 1000,
        currencyCode: 'XRP',
        relatedUserId: alice.id,
        status: 'SUCCESS',
      },
    ],
  });

  console.log('Created orders and transactions');
  console.log('\nSeed complete!');
  console.log('\nTest credentials (all use password: password123):');
  console.log('  alice@example.com');
  console.log('  bob@example.com');
  console.log('  charlie@example.com');
  console.log('  dana@example.com');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
