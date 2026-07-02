import { Response } from 'express';
import { Decimal } from '@prisma/client/runtime/library';
import { AuthRequest } from '../middleware/auth.middleware';
import { asyncHandler } from '../middleware/asyncHandler';
import { AppError } from '../errors/AppError';
import * as OrderModel from '../models/order.model';
import * as AdModel from '../models/advertisement.model';
import prisma from '../models/prisma';
import { settleOrder } from '../services/order.service';
import { CreateOrderInput } from '../validators/order.validator';

export const getMyOrders = asyncHandler(async (req: AuthRequest, res: Response) => {
  const [buyOrders, sellOrders] = await Promise.all([
    OrderModel.findByBuyer(req.userId!),
    OrderModel.findBySeller(req.userId!),
  ]);
  res.json({ buyOrders, sellOrders });
});

export const createOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { adId, cryptoAmount } = req.body as CreateOrderInput;

  const ad = await AdModel.findById(adId);
  if (!ad || ad.status !== 'ACTIVE') throw new AppError(404, 'Advertisement not found or not active');
  if (ad.userId === req.userId) throw new AppError(400, 'Cannot create an order on your own advertisement');

  const cryptoDecimal = new Decimal(cryptoAmount);
  if (cryptoDecimal.gt(ad.availableAmount)) throw new AppError(400, 'Requested amount exceeds available amount');

  const fiatAmount = cryptoDecimal.times(ad.pricePerUnit);
  if (fiatAmount.lt(ad.minLimit) || fiatAmount.gt(ad.maxLimit)) {
    throw new AppError(400, `Fiat amount ${fiatAmount} is outside the allowed range [${ad.minLimit}, ${ad.maxLimit}]`);
  }

  const buyerId = ad.type === 'SELL' ? req.userId! : ad.userId;
  const sellerId = ad.type === 'SELL' ? ad.userId : req.userId!;

  const order = await prisma.order.create({
    data: { adId, buyerId, sellerId, cryptoAmount, fiatAmount, status: 'PENDING_PAYMENT' },
  });

  res.status(201).json(order);
});

export const markOrderPaid = asyncHandler(async (req: AuthRequest, res: Response) => {
  const orderId = parseInt(req.params['id'] as string, 10);
  const order = await OrderModel.findById(orderId);

  if (!order) throw new AppError(404, 'Order not found');
  if (order.buyerId !== req.userId) throw new AppError(403, 'Only the buyer can mark an order as paid');
  if (order.status !== 'PENDING_PAYMENT') throw new AppError(400, 'Order is not in PENDING_PAYMENT status');

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: { status: 'PAID' },
  });

  res.json(updated);
});

export const confirmOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const orderId = parseInt(req.params['id'] as string, 10);
  const order = await OrderModel.findById(orderId);

  if (!order) throw new AppError(404, 'Order not found');
  if (order.sellerId !== req.userId) throw new AppError(403, 'Only the seller can confirm an order');

  const settled = await settleOrder(orderId);
  res.json(settled);
});

export const cancelOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const orderId = parseInt(req.params['id'] as string, 10);
  const order = await OrderModel.findById(orderId);

  if (!order) throw new AppError(404, 'Order not found');
  if (order.buyerId !== req.userId && order.sellerId !== req.userId) throw new AppError(403, 'Access denied');
  if (!['PENDING_PAYMENT', 'PAID'].includes(order.status)) {
    throw new AppError(400, 'Order cannot be cancelled in its current status');
  }

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: { status: 'CANCELLED' },
  });

  res.json(updated);
});
