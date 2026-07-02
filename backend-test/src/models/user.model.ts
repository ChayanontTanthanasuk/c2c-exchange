import prisma from './prisma';

export function findById(id: number) {
  return prisma.user.findUnique({ where: { id } });
}

export function findByEmail(email: string) {
  return prisma.user.findUnique({ where: { email } });
}

/** User with all wallets (like hasMany Wallets) */
export function findWithWallets(userId: number) {
  return prisma.user.findUnique({
    where: { id: userId },
    include: { wallets: true },
  });
}

/** User with all their advertisements */
export function findWithAdvertisements(userId: number) {
  return prisma.user.findUnique({
    where: { id: userId },
    include: {
      advertisements: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });
}

/** User with all orders (as buyer or seller) */
export function findWithOrders(userId: number) {
  return prisma.user.findUnique({
    where: { id: userId },
    include: {
      buyOrders: { include: { advertisement: true, seller: true } },
      sellOrders: { include: { advertisement: true, buyer: true } },
    },
  });
}
