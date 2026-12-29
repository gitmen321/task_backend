import type { RequestHandler } from 'express';
import { AppError } from '../../common/errors/app-error';
import { requestService } from './request.service';
import { listRequestsQuerySchema } from './request.schemas';
import type { CreateRequestInput } from './request.schemas';

export const createRequest: RequestHandler = async (req, res, next) => {
  const userId = req.auth?.userId;

  if (!userId) {
    next(new AppError(401, 'AUTHENTICATION_REQUIRED', 'A Bearer token is required.'));
    return;
  }

  try {
    const request = await requestService.create(
      req.body as CreateRequestInput,
      userId,
    );

    res.status(201).json({ data: request });
  } catch (error) {
    next(error);
  }
};

export const listRequests: RequestHandler = async (req, res, next) => {
  const result = listRequestsQuerySchema.safeParse(req.query);

  if (!result.success) {
    const message = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'query'}: ${issue.message}`)
      .join('; ');

    next(new AppError(400, 'VALIDATION_ERROR', message));
    return;
  }

  try {
    const requests = await requestService.list(result.data);
    res.status(200).json(requests);
  } catch (error) {
    next(error);
  }
};