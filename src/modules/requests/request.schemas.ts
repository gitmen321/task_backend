import { z } from 'zod';

const budgetAedSchema = z
  .number()
  .finite()
  .min(0.01)
  .max(9_999_999_999.99)
  .refine((value) => {
    const decimalPart = value.toString().split('.')[1];
    return decimalPart === undefined || decimalPart.length <= 2;
  }, 'Budget can have at most two decimal places.');

export const createRequestSchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    category: z.string().trim().min(2).max(60).toLowerCase(),
    budgetAed: budgetAedSchema,
    city: z.string().trim().min(2).max(100),
  })
  .strict();

export const listRequestsQuerySchema = z
  .object({
    category: z.string().trim().min(2).max(60).toLowerCase().optional(),
    cursor: z.string().uuid().optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type ListRequestsQuery = z.infer<typeof listRequestsQuerySchema>;