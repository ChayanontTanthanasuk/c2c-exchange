import { z } from 'zod';

export const createAdSchema = z.object({
  type: z.enum(['BUY', 'SELL']),
  cryptoCurrency: z.enum(['BTC', 'ETH', 'XRP', 'DOGE']),
  fiatCurrency: z.enum(['THB', 'USD']),
  pricePerUnit: z.number().positive(),
  totalAmount: z.number().positive(),
  minLimit: z.number().positive(),
  maxLimit: z.number().positive(),
  termsInstruction: z.string().max(2000).optional(),
}).refine((d) => d.minLimit <= d.maxLimit, {
  message: 'minLimit must be less than or equal to maxLimit',
  path: ['minLimit'],
});

export type CreateAdInput = z.infer<typeof createAdSchema>;
