import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { AppError } from '../errors/app-error';

export const authenticate: RequestHandler = (req, _res, next) => {
  const authorization = req.header('authorization');

  if (!authorization?.startsWith('Bearer ')) {
    next(new AppError(401, 'AUTHENTICATION_REQUIRED', 'A Bearer token is required.'));
    return;
  }

  const token = authorization.slice('Bearer '.length).trim();

  try {
    const payload = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
    });

    if (typeof payload === 'string' || typeof payload.sub !== 'string') {
      next(new AppError(401, 'INVALID_TOKEN', 'Access token is invalid or expired.'));
      return;
    }

    req.auth = { userId: payload.sub };
    next();
  } catch {
    next(new AppError(401, 'INVALID_TOKEN', 'Access token is invalid or expired.'));
  }
};