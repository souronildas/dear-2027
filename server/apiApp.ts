import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import apiRouter from './routes/api.ts';

export function isAllowedOrigin(origin?: string): boolean {
  if (!origin) return true;
  const allowedOrigins = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (allowedOrigins.includes(origin)) return true;
  try {
    const parsed = new URL(origin);
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') return true;
    if (parsed.hostname.endsWith('.run.app')) return true;
    if (parsed.hostname.endsWith('.vercel.app')) return true;
  } catch {
    return false;
  }
  return allowedOrigins.length === 0;
}

export function attachApiMiddleware(app: Express): void {
  app.set('trust proxy', 1);

  // Security headers compatible with iframe previews, popups, and Firebase/Google Fonts
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: false,
      crossOriginResourcePolicy: false,
      originAgentCluster: false,
      frameguard: false,
    }),
  );

  const corsOptions: cors.CorsOptions = {
    origin: (origin, callback) => {
      callback(null, isAllowedOrigin(origin));
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 204,
  };

  app.use('/api', cors(corsOptions));
  app.options('/api/*', cors(corsOptions));

  app.use(express.json({ limit: '64kb' }));

  // Clean JSON message for malformed JSON request payloads
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (
      err instanceof SyntaxError &&
      typeof err === 'object' &&
      err !== null &&
      'status' in err &&
      (err as { status?: number }).status === 400
    ) {
      res.status(400).json({ error: 'Invalid request format. Please refresh the page and try again.' });
      return;
    }
    next(err);
  });

  // API routes
  app.use('/api', apiRouter);

  // JSON 404 handler for unknown API endpoints
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });
}

export function attachErrorHandler(app: Express): void {
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled server error:', err);
    if (res.headersSent) return;
    res.status(500).json({ error: 'Something unexpected happened. Please try again.' });
  });
}

/**
 * Standalone Express instance exported for Vercel serverless deployment (/api/index.js).
 */
export function createApiApp(): Express {
  const app = express();
  attachApiMiddleware(app);
  attachErrorHandler(app);
  return app;
}

const apiApp = createApiApp();
export default apiApp;
