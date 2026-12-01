import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { getEnvConfig } from './config/env.js';
import { createTranslationService } from './services/translateService.js';
import { createTranslateRouter } from './routes/translateRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const LOOPBACK_ORIGIN_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;

function isOriginAllowed(origin, config) {
  if (!origin) {
    return true;
  }
  if (config.corsOrigins.includes('*') || config.corsOrigins.includes(origin)) {
    return true;
  }
  if (config.nodeEnv !== 'production' && LOOPBACK_ORIGIN_REGEX.test(origin)) {
    return true;
  }
  return false;
}

export function createApp({ config = getEnvConfig(), translationClient } = {}) {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (isOriginAllowed(origin, config)) {
          return callback(null, true);
        }
        const err = new Error('Origin not allowed by CORS policy.');
        err.statusCode = 403;
        err.code = 'CORS_ORIGIN_DENIED';
        return callback(err);
      },
    })
  );
  app.use(express.json({ limit: '64kb' }));

  const limiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many translation requests. Please wait a moment and try again.',
      code: 'RATE_LIMIT_EXCEEDED',
    },
  });

  app.use('/api', limiter);

  const translationService = createTranslationService({
    config,
    client: translationClient,
  });

  app.use(
    '/api',
    createTranslateRouter({
      translationService,
      maxTextLength: config.maxTextLength,
    })
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
