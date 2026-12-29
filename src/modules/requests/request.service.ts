import { RequestRepository } from './request.repository';
import type { CreateRequestInput, ListRequestsQuery } from './request.schemas';

const requestRepository = new RequestRepository();

export class RequestService {
  create(input: CreateRequestInput, userId: string) {
    return requestRepository.create(input, userId);
  }

  list(query: ListRequestsQuery) {
    return requestRepository.list(query);
  }
}

export const requestService = new RequestService();