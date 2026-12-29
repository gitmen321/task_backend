import { Router } from 'express';
import {rateLimit} from 'express-rate-limit';
import { validateBody } from '../../common/validation/validate-body';
import { login, register } from './auth.controller';
import { credentialsSchema } from './auth.schemas';

export const authRouter = Router();

authRouter.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);

authRouter.post('/register', validateBody(credentialsSchema), register);
authRouter.post('/login', validateBody(credentialsSchema), login);