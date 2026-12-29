import { z } from 'zod';

const amountAedSchema = z
  .number()
  .finite()
  .min(0.01)
  .max(9_999_999_999.99)
  .refine((value) => {
    const decimalPart = value.toString().split('.')[1];
    return decimalPart === undefined || decimalPart.length <= 2;
  }, 'Amount can have at most two decimal places.');

export const createQuoteSchema = z
  .object({
    amountAed: amountAedSchema,
    message: z.string().trim().max(1000).optional(),
  })
  .strict();

export const quoteParamsSchema = z
  .object({
    requestId: z.string().uuid(),
  })
  .strict();

export type CreateQuoteInput = z.infer<typeof createQuoteSchema>;