import { Decimal } from '@prisma/client/runtime/library';
import prisma from '../models/prisma';
import { AppError } from '../errors/AppError';

export async function createWallet(userId: number, currencyCode: string) {
  return prisma.wallet.create({
    data: { userId, currencyCode, balance: 0, frozenBalance: 0 },
  });
}

/** Lock crypto amount when creating a SELL advertisement */
export async function lockForAdvertisement(userId: number, currencyCode: string, amount: Decimal) {
  const wallet = await prisma.wallet.findUnique({
    where: { userId_currencyCode: { userId, currencyCode } },
  });
  if (!wallet) throw new AppError(404, `Wallet for ${currencyCode} not found`);
  if (wallet.balance.lt(amount)) throw new AppError(400, 'Insufficient balance');

  return prisma.wallet.update({
    where: { id: wallet.id },
    data: {
      balance: { decrement: amount },
      frozenBalance: { increment: amount },
    },
  });
}

/** Release locked crypto back to balance when cancelling an advertisement */
export async function unlockFromAdvertisement(userId: number, currencyCode: string, amount: Decimal) {
  const wallet = await prisma.wallet.findUnique({
    where: { userId_currencyCode: { userId, currencyCode } },
  });
  if (!wallet) throw new AppError(404, `Wallet for ${currencyCode} not found`);

  return prisma.wallet.update({
    where: { id: wallet.id },
    data: {
      frozenBalance: { decrement: amount },
      balance: { increment: amount },
    },
  });
}
