import { prisma } from '../../db/prisma';
import type { CreateQuoteInput } from './quote.schemas';

export class QuoteRepository {
  findRequestOwner(requestId: string) {
    return prisma.quoteRequest.findUnique({
      where: { id: requestId },
      select: { createdById: true },
    });
  }

  create(requestId: string, providerId: string, input: CreateQuoteInput) {
    return prisma.quote.create({
      data: {
        requestId,
        providerId,
        amountAed: input.amountAed,
        message: input.message,
      },
      select: {
        id: true,
        requestId: true,
        amountAed: true,
        message: true,
        createdAt: true,
      },
    });
  }
}   