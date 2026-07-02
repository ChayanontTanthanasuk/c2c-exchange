import { z } from 'zod';

export const createOrderSchema = z.object({
  adId: z.number().int().positive(),
  cryptoAmount: z.number().positive(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
