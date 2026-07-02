import prisma from './prisma';

export function findById(id: number) {
  return prisma.order.findUnique({ where: { id } });
}

/** Order with buyer, seller, advertisement and transactions — full detail view */
export function findWithDetails(orderId: number) {
  return prisma.order.findUnique({
    where: { id: orderId },
    include: {
      buyer: { select: { id: true, username: true, email: true } },
      seller: { select: { id: true, username: true, email: true } },
      advertisement: true,
      transactions: { orderBy: { createdAt: 'asc' } },
    },
  });
}

/** Orders where user is buyer (like belongsTo Advertisement, hasMany) */
export function findByBuyer(buyerId: number) {
  return prisma.order.findMany({
    where: { buyerId },
    include: {
      advertisement: { select: { cryptoCurrency: true, fiatCurrency: true } },
      seller: { select: { id: true, username: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

/** Orders where user is seller */
export function findBySeller(sellerId: number) {
  return prisma.order.findMany({
    where: { sellerId },
    include: {
      advertisement: { select: { cryptoCurrency: true, fiatCurrency: true } },
      buyer: { select: { id: true, username: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}
