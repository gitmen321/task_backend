import { Router } from 'express';
import { authenticate } from '../../common/middleware/authenticate';
import { validateBody } from '../../common/validation/validate-body';
import { createRequest, listRequests } from './request.controller';
import { createRequestSchema } from './request.schemas';

export const requestRouter = Router();

requestRouter.use(authenticate);
requestRouter.get('/', listRequests);
requestRouter.post('/', validateBody(createRequestSchema), createRequest);