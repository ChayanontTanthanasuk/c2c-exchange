import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { getMyWallets, createWalletHandler, getWalletTransactions } from '../controllers/wallet.controller';
import { createWalletSchema } from '../validators/wallet.validator';

const router = Router();

router.use(authenticate);

router.get('/', getMyWallets);
router.post('/', validate(createWalletSchema), createWalletHandler);
router.get('/:id/transactions', getWalletTransactions);

export default router;
