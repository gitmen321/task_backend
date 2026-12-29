import { Router } from 'express';
import { authenticate } from '../../common/middleware/authenticate';
import { validateBody } from '../../common/validation/validate-body';
import { createQuote } from './quote.controller';
import { createQuoteSchema } from './quote.schemas';

export const quoteRouter = Router();

quoteRouter.post(
  '/:requestId/quotes',
  authenticate,
  validateBody(createQuoteSchema),
  createQuote,
);