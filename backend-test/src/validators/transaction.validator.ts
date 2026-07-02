import { z } from 'zod';

export const internalTransferSchema = z.object({
  toUserId: z.number().int().positive(),
  currencyCode: z.string().min(2).max(10),
  amount: z.number().positive(),
});

export const externalTransferSchema = z.object({
  currencyCode: z.string().min(2).max(10),
  amount: z.number().positive(),
  externalAddress: z.string().min(10).max(255),
});

export type InternalTransferInput = z.infer<typeof internalTransferSchema>;
export type ExternalTransferInput = z.infer<typeof externalTransferSchema>;
