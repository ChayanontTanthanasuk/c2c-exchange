import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { listAdvertisements, createAdvertisement, cancelAdvertisement } from '../controllers/advertisement.controller';
import { createAdSchema } from '../validators/advertisement.validator';

const router = Router();

router.get('/', listAdvertisements);
router.post('/', authenticate, validate(createAdSchema), createAdvertisement);
router.put('/:id/cancel', authenticate, cancelAdvertisement);

export default router;
