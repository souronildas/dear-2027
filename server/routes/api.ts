import { Router } from 'express';
import {
  healthCheck,
  prepareFutureLetter,
  prepareJourney,
  prepareSecretMessage,
  prepareWish,
} from '../controllers/sanctuaryController.ts';
import { createRateLimiter } from '../middleware/rateLimit.ts';

const apiRouter = Router();

apiRouter.get('/health', healthCheck);

apiRouter.post(
  '/wishes/prepare',
  createRateLimiter({
    scope: 'wishes',
    windowMs: 60 * 1000,
    maxRequests: 8,
    message: 'You have added several stars recently. Please wait a moment before sending another wish.',
  }),
  prepareWish,
);

apiRouter.post(
  '/letters/prepare',
  createRateLimiter({
    scope: 'letters',
    windowMs: 5 * 60 * 1000,
    maxRequests: 10,
    message: 'Please wait a few minutes before sealing another letter.',
  }),
  prepareFutureLetter,
);

apiRouter.post(
  '/secrets/prepare',
  createRateLimiter({
    scope: 'secrets',
    windowMs: 5 * 60 * 1000,
    maxRequests: 12,
    message: 'Please pause briefly before sealing another secret note.',
  }),
  prepareSecretMessage,
);

apiRouter.post(
  '/journeys/prepare',
  createRateLimiter({
    scope: 'journeys',
    windowMs: 60 * 1000,
    maxRequests: 15,
  }),
  prepareJourney,
);

export default apiRouter;
