import { Decimal } from '@prisma/client/runtime/library';
import prisma from '../models/prisma';
import { AppError } from '../errors/AppError';

/** Internal transfer: move crypto between two users inside the system */
export async function internalTransfer(
  fromUserId: number,
  toUserId: number,
  currencyCode: string,
  amount: Decimal,
) {
  const fromWallet = await prisma.wallet.findUnique({
    where: { userId_currencyCode: { userId: fromUserId, currencyCode } },
  });
  if (!fromWallet) throw new AppError(404, `Sender wallet for ${currencyCode} not found`);
  if (fromWallet.balance.lt(amount)) throw new AppError(400, 'Insufficient balance');

  const toUser = await prisma.user.findUnique({ where: { id: toUserId } });
  if (!toUser) throw new AppError(404, 'Recipient user not found');

  let toWallet = await prisma.wallet.findUnique({
    where: { userId_currencyCode: { userId: toUserId, currencyCode } },
  });

  return prisma.$transaction(async (tx) => {
    if (!toWallet) {
      toWallet = await tx.wallet.create({
        data: { userId: toUserId, currencyCode, balance: 0, frozenBalance: 0 },
      });
    }

    await tx.wallet.update({
      where: { id: fromWallet.id },
      data: { balance: { decrement: amount } },
    });

    await tx.wallet.update({
      where: { id: toWallet.id },
      data: { balance: { increment: amount } },
    });

    await tx.transaction.create({
      data: {
        userId: fromUserId,
        walletId: fromWallet.id,
        type: 'INTERNAL_TRANSFER',
        amount: new Decimal(amount).negated(),
        currencyCode,
        relatedUserId: toUserId,
        status: 'SUCCESS',
      },
    });

    return tx.transaction.create({
      data: {
        userId: toUserId,
        walletId: toWallet.id,
        type: 'INTERNAL_TRANSFER',
        amount,
        currencyCode,
        relatedUserId: fromUserId,
        status: 'SUCCESS',
      },
    });
  });
}

/** External transfer out: withdraw crypto to an on-chain address */
export async function externalTransferOut(
  userId: number,
  currencyCode: string,
  amount: Decimal,
  externalAddress: string,
) {
  const wallet = await prisma.wallet.findUnique({
    where: { userId_currencyCode: { userId, currencyCode } },
  });
  if (!wallet) throw new AppError(404, `Wallet for ${currencyCode} not found`);
  if (wallet.balance.lt(amount)) throw new AppError(400, 'Insufficient balance');

  return prisma.$transaction(async (tx) => {
    await tx.wallet.update({
      where: { id: wallet.id },
      data: { balance: { decrement: amount } },
    });

    return tx.transaction.create({
      data: {
        userId,
        walletId: wallet.id,
        type: 'EXTERNAL_TRANSFER_OUT',
        amount: new Decimal(amount).negated(),
        currencyCode,
        externalAddress,
        status: 'PENDING',
        metadata: { note: 'Awaiting blockchain confirmation' },
      },
    });
  });
}
