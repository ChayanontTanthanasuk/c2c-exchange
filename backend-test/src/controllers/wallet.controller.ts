import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { asyncHandler } from '../middleware/asyncHandler';
import { AppError } from '../errors/AppError';
import * as WalletModel from '../models/wallet.model';
import { createWallet } from '../services/wallet.service';
import { CreateWalletInput } from '../validators/wallet.validator';

export const getMyWallets = asyncHandler(async (req: AuthRequest, res: Response) => {
  const wallets = await WalletModel.findAllByUser(req.userId!);
  res.json(wallets);
});

export const createWalletHandler = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { currencyCode } = req.body as CreateWalletInput;

  const existing = await WalletModel.findByUserAndCurrency(req.userId!, currencyCode);
  if (existing) throw new AppError(409, `Wallet for ${currencyCode} already exists`);

  const wallet = await createWallet(req.userId!, currencyCode);
  res.status(201).json(wallet);
});

export const getWalletTransactions = asyncHandler(async (req: AuthRequest, res: Response) => {
  const walletId = parseInt(req.params['id'] as string, 10);
  const walletWithTx = await WalletModel.findWithTransactions(walletId);

  if (!walletWithTx) throw new AppError(404, 'Wallet not found');
  if (walletWithTx.userId !== req.userId) throw new AppError(403, 'Access denied');

  res.json(walletWithTx);
});
