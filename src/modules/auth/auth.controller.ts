import type { RequestHandler } from 'express';
import { authService } from './auth.service';
import type { Credentials } from './auth.schemas';

export const register: RequestHandler = async (req, res, next) => {
  try {
    const result = await authService.register(req.body as Credentials);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

export const login: RequestHandler = async (req, res, next) => {
  try {
    const result = await authService.login(req.body as Credentials);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};