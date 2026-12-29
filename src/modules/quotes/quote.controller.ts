import type { RequestHandler } from 'express';
import { AppError } from '../../common/errors/app-error';
import { quoteService } from './quote.service';
import { quoteParamsSchema } from './quote.schemas';
import type { CreateQuoteInput } from './quote.schemas';

export const createQuote: RequestHandler = async (req, res, next) => {
  const userId = req.auth?.userId;

  if (!userId) {
    next(new AppError(401, 'AUTHENTICATION_REQUIRED', 'A Bearer token is required.'));
    return;
  }

  const params = quoteParamsSchema.safeParse(req.params);

  if (!params.success) {
    next(new AppError(400, 'VALIDATION_ERROR', 'A valid request ID is required.'));
    return;
  }

  try {
    const quote = await quoteService.create(
      params.data.requestId,
      userId,
      req.body as CreateQuoteInput,
    );

    res.status(201).json({ data: quote });
  } catch (error) {
    next(error);
  }
};