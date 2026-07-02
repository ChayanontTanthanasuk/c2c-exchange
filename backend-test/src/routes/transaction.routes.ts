import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { getMyTransactions, internalTransferHandler, externalTransferHandler } from '../controllers/transaction.controller';
import { internalTransferSchema, externalTransferSchema } from '../validators/transaction.validator';

const router = Router();

router.use(authenticate);

router.get('/', getMyTransactions);
router.post('/internal', validate(internalTransferSchema), internalTransferHandler);
router.post('/external', validate(externalTransferSchema), externalTransferHandler);

export default router;
