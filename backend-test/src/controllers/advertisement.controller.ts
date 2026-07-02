import { Request, Response } from 'express';
import { AdType } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { AuthRequest } from '../middleware/auth.middleware';
import { asyncHandler } from '../middleware/asyncHandler';
import { AppError } from '../errors/AppError';
import * as AdModel from '../models/advertisement.model';
import prisma from '../models/prisma';
import { lockForAdvertisement, unlockFromAdvertisement } from '../services/wallet.service';
import { CreateAdInput } from '../validators/advertisement.validator';

export const listAdvertisements = asyncHandler(async (req: Request, res: Response) => {
  const type = req.query.type as AdType | undefined;
  const cryptoCurrency = req.query.crypto as string | undefined;
  const fiatCurrency = req.query.fiat as string | undefined;

  const ads = await AdModel.findActiveList({ type, cryptoCurrency, fiatCurrency });
  res.json(ads);
});

export const createAdvertisement = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = req.body as CreateAdInput;

  if (data.type === 'SELL') {
    await lockForAdvertisement(req.userId!, data.cryptoCurrency, new Decimal(data.totalAmount));
  }

  const ad = await prisma.advertisement.create({
    data: {
      userId: req.userId!,
      type: data.type,
      cryptoCurrency: data.cryptoCurrency,
      fiatCurrency: data.fiatCurrency,
      pricePerUnit: data.pricePerUnit,
      totalAmount: data.totalAmount,
      availableAmount: data.totalAmount,
      minLimit: data.minLimit,
      maxLimit: data.maxLimit,
      termsInstruction: data.termsInstruction,
    },
  });

  res.status(201).json(ad);
});

export const cancelAdvertisement = asyncHandler(async (req: AuthRequest, res: Response) => {
  const adId = parseInt(req.params['id'] as string, 10);
  const ad = await AdModel.findById(adId);

  if (!ad) throw new AppError(404, 'Advertisement not found');
  if (ad.userId !== req.userId) throw new AppError(403, 'Access denied');
  if (ad.status !== 'ACTIVE') throw new AppError(400, 'Only ACTIVE advertisements can be cancelled');

  if (ad.type === 'SELL') {
    await unlockFromAdvertisement(req.userId!, ad.cryptoCurrency, new Decimal(ad.availableAmount));
  }

  const updated = await prisma.advertisement.update({
    where: { id: adId },
    data: { status: 'CANCELLED' },
  });

  res.json(updated);
});
