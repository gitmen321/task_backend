import type { RequestHandler } from 'express';
import { z } from 'zod';
import { AppError } from '../errors/app-error';

export function validateBody<T extends z.ZodType>(schema: T): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const message = result.error.issues
        .map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`)
        .join('; ');

      next(new AppError(400, 'VALIDATION_ERROR', message));
      return;
    }

    req.body = result.data;
    next();
  };
}