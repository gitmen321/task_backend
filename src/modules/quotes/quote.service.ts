import { AppError } from '../../common/errors/app-error';
import { QuoteRepository } from './quote.repository';
import type { CreateQuoteInput } from './quote.schemas';

const quoteRepository = new QuoteRepository();

export class QuoteService {
  async create(requestId: string, providerId: string, input: CreateQuoteInput) {
    const request = await quoteRepository.findRequestOwner(requestId);

    if (!request) {
      throw new AppError(404, 'REQUEST_NOT_FOUND', 'Request not found.');
    }

    if (request.createdById === providerId) {
      throw new AppError(
        403,
        'CANNOT_QUOTE_OWN_REQUEST',
        'You cannot submit a quote for your own request.',
      );
    }

    try {
      return await quoteRepository.create(requestId, providerId, input);
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new AppError(
          409,
          'QUOTE_ALREADY_EXISTS',
          'You have already submitted a quote for this request.',
        );
      }

      throw error;
    }
  }
}

export const quoteService = new QuoteService();