import { AdType } from '@prisma/client';
import prisma from './prisma';

export function findById(id: number) {
  return prisma.advertisement.findUnique({ where: { id } });
}

/** Advertisement with its owner user info */
export function findWithUser(adId: number) {
  return prisma.advertisement.findUnique({
    where: { id: adId },
    include: { user: { select: { id: true, username: true, email: true } } },
  });
}

/** Advertisement with all child orders */
export function findWithOrders(adId: number) {
  return prisma.advertisement.findUnique({
    where: { id: adId },
    include: {
      orders: {
        include: { buyer: { select: { id: true, username: true } } },
      },
    },
  });
}

/** Active advertisement list with optional filters — used for the marketplace listing */
export function findActiveList(filters: { type?: AdType; cryptoCurrency?: string; fiatCurrency?: string }) {
  return prisma.advertisement.findMany({
    where: {
      status: 'ACTIVE',
      ...(filters.type && { type: filters.type }),
      ...(filters.cryptoCurrency && { cryptoCurrency: filters.cryptoCurrency }),
      ...(filters.fiatCurrency && { fiatCurrency: filters.fiatCurrency }),
    },
    include: {
      user: { select: { id: true, username: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}
