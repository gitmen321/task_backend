import { prisma } from '../../db/prisma';
import type { CreateRequestInput, ListRequestsQuery } from './request.schemas';

export class RequestRepository {
  async create(input: CreateRequestInput, userId: string) {
    const request = await prisma.quoteRequest.create({
      data: {
        title: input.title,
        category: input.category,
        budgetAed: input.budgetAed,
        city: input.city,
        createdById: userId,
      },
      select: {
        id: true,
        title: true,
        category: true,
        budgetAed: true,
        city: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return { ...request, quoteCount: 0 };
  }

  async list(query: ListRequestsQuery) {
    const rows = await prisma.quoteRequest.findMany({
      where: query.category ? { category: query.category } : undefined,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      cursor: query.cursor ? { id: query.cursor } : undefined,
      skip: query.cursor ? 1 : 0,
      take: query.limit + 1,
      include: {
        _count: { select: { quotes: true } },
      },
    });

    const hasMore = rows.length > query.limit;

    const items = rows.slice(0, query.limit).map(({ _count, ...request }) => ({
      ...request,
      quoteCount: _count.quotes,
    }));

    return {
      items,
      pagination: {
        limit: query.limit,
        hasMore,
        nextCursor: hasMore ? items.at(-1)?.id ?? null : null,
      },
    };
  }
}