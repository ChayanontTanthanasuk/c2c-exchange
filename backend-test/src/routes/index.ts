import { Router } from 'express';
import authRoutes from './auth.routes';
import walletRoutes from './wallet.routes';
import advertisementRoutes from './advertisement.routes';
import orderRoutes from './order.routes';
import transactionRoutes from './transaction.routes';

export const router = Router();

router.use('/auth', authRoutes);
router.use('/wallets', walletRoutes);
router.use('/advertisements', advertisementRoutes);
router.use('/orders', orderRoutes);
router.use('/transactions', transactionRoutes);
