import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { getMyOrders, createOrder, markOrderPaid, confirmOrder, cancelOrder } from '../controllers/order.controller';
import { createOrderSchema } from '../validators/order.validator';

const router = Router();

router.use(authenticate);

router.get('/', getMyOrders);
router.post('/', validate(createOrderSchema), createOrder);
router.put('/:id/pay', markOrderPaid);
router.put('/:id/confirm', confirmOrder);
router.put('/:id/cancel', cancelOrder);

export default router;
