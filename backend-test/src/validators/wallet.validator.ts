import { z } from 'zod';

export const SUPPORTED_CURRENCIES = ['THB', 'USD', 'BTC', 'ETH', 'XRP', 'DOGE'] as const;

export const createWalletSchema = z.object({
  currencyCode: z.enum(SUPPORTED_CURRENCIES),
});

export type CreateWalletInput = z.infer<typeof createWalletSchema>;
