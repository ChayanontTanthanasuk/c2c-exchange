import { Response } from 'express';
import { Decimal } from '@prisma/client/runtime/library';
import { AuthRequest } from '../middleware/auth.middleware';
import { asyncHandler } from '../middleware/asyncHandler';
import { AppError } from '../errors/AppError';
import * as TransactionModel from '../models/transaction.model';
import { internalTransfer, externalTransferOut } from '../services/transaction.service';
import { InternalTransferInput, ExternalTransferInput } from '../validators/transaction.validator';

export const getMyTransactions = asyncHandler(async (req: AuthRequest, res: Response) => {
  const transactions = await TransactionModel.findByUser(req.userId!);
  res.json(transactions);
});

export const internalTransferHandler = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { toUserId, currencyCode, amount } = req.body as InternalTransferInput;

  if (toUserId === req.userId) throw new AppError(400, 'Cannot transfer to yourself');

  const tx = await internalTransfer(req.userId!, toUserId, currencyCode, new Decimal(amount));
  res.status(201).json(tx);
});

export const externalTransferHandler = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { currencyCode, amount, externalAddress } = req.body as ExternalTransferInput;

  const tx = await externalTransferOut(req.userId!, currencyCode, new Decimal(amount), externalAddress);
  res.status(201).json(tx);
});
