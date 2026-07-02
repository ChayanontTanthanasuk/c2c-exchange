import { Decimal } from '@prisma/client/runtime/library';
import prisma from '../models/prisma';
import { AppError } from '../errors/AppError';

/**
 * Atomically settle a SUCCESS order:
 * 1. Deduct frozen_balance from seller
 * 2. Add balance to buyer
 * 3. Reduce advertisement available_amount
 * 4. Write two Transaction ledger entries (debit + credit)
 * 5. Mark order SUCCESS
 */
export async function settleOrder(orderId: number) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { advertisement: true },
  });
  if (!order) throw new AppError(404, 'Order not found');
  if (order.status !== 'PAID') throw new AppError(400, 'Order must be in PAID status to confirm');

  const { buyerId, sellerId, cryptoAmount, advertisement } = order;
  const { cryptoCurrency } = advertisement;

  const sellerWallet = await prisma.wallet.findUnique({
    where: { userId_currencyCode: { userId: sellerId, currencyCode: cryptoCurrency } },
  });
  if (!sellerWallet) throw new AppError(404, 'Seller wallet not found');

  let buyerWallet = await prisma.wallet.findUnique({
    where: { userId_currencyCode: { userId: buyerId, currencyCode: cryptoCurrency } },
  });

  return prisma.$transaction(async (tx) => {
    // Create buyer wallet if it doesn't exist
    if (!buyerWallet) {
      buyerWallet = await tx.wallet.create({
        data: { userId: buyerId, currencyCode: cryptoCurrency, balance: 0, frozenBalance: 0 },
      });
    }

    // Deduct from seller frozen balance
    await tx.wallet.update({
      where: { id: sellerWallet.id },
      data: { frozenBalance: { decrement: cryptoAmount } },
    });

    // Credit to buyer balance
    await tx.wallet.update({
      where: { id: buyerWallet.id },
      data: { balance: { increment: cryptoAmount } },
    });

    // Reduce advertisement available amount
    const newAvailable = new Decimal(advertisement.availableAmount).minus(cryptoAmount);
    await tx.advertisement.update({
      where: { id: advertisement.id },
      data: {
        availableAmount: newAvailable,
        status: newAvailable.lte(0) ? 'COMPLETED' : 'ACTIVE',
      },
    });

    // Ledger: debit seller
    await tx.transaction.create({
      data: {
        userId: sellerId,
        walletId: sellerWallet.id,
        type: 'C2C_TRADE',
        amount: new Decimal(cryptoAmount).negated(),
        currencyCode: cryptoCurrency,
        relatedUserId: buyerId,
        orderId,
        status: 'SUCCESS',
      },
    });

    // Ledger: credit buyer
    await tx.transaction.create({
      data: {
        userId: buyerId,
        walletId: buyerWallet.id,
        type: 'C2C_TRADE',
        amount: cryptoAmount,
        currencyCode: cryptoCurrency,
        relatedUserId: sellerId,
        orderId,
        status: 'SUCCESS',
      },
    });

    // Mark order SUCCESS
    return tx.order.update({
      where: { id: orderId },
      data: { status: 'SUCCESS' },
    });
  });
}
