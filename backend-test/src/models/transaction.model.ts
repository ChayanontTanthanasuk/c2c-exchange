import prisma from './prisma';

export function findById(id: number) {
  return prisma.transaction.findUnique({ where: { id } });
}

/** Transaction with wallet and related user info */
export function findWithDetails(txId: number) {
  return prisma.transaction.findUnique({
    where: { id: txId },
    include: {
      wallet: true,
      relatedUser: { select: { id: true, username: true } },
      order: true,
    },
  });
}

/** All transactions for a user */
export function findByUser(userId: number) {
  return prisma.transaction.findMany({
    where: { userId },
    include: {
      wallet: { select: { currencyCode: true } },
      relatedUser: { select: { id: true, username: true } },
      order: { select: { id: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

/** All transactions for a specific wallet */
export function findByWallet(walletId: number) {
  return prisma.transaction.findMany({
    where: { walletId },
    include: {
      relatedUser: { select: { id: true, username: true } },
      order: { select: { id: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}
