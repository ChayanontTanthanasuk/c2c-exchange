import prisma from './prisma';

export function findById(id: number) {
  return prisma.wallet.findUnique({ where: { id } });
}

export function findByUserAndCurrency(userId: number, currencyCode: string) {
  return prisma.wallet.findUnique({ where: { userId_currencyCode: { userId, currencyCode } } });
}

/** Wallet with its transaction history */
export function findWithTransactions(walletId: number) {
  return prisma.wallet.findUnique({
    where: { id: walletId },
    include: {
      transactions: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });
}

export function findAllByUser(userId: number) {
  return prisma.wallet.findMany({ where: { userId }, orderBy: { currencyCode: 'asc' } });
}
