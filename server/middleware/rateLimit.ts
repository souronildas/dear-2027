import type { Request, Response, NextFunction } from 'express';

interface RateBucket {
  timestamps: number[];
}

const buckets = new Map<string, RateBucket>();

// Periodic cleanup so memory never grows unbounded
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets.entries()) {
    const active = bucket.timestamps.filter((ts) => now - ts < 15 * 60 * 1000);
    if (active.length === 0) {
      buckets.delete(key);
    } else {
      bucket.timestamps = active;
    }
  }
}, CLEANUP_INTERVAL_MS).unref();

function getClientKey(req: Request, scope: string): string {
  const forwarded = req.headers['x-forwarded-for'];
  const ip =
    typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : req.socket.remoteAddress || 'unknown';
  return `${scope}:${ip}`;
}

export function createRateLimiter(options: {
  scope: string;
  windowMs: number;
  maxRequests: number;
  message?: string;
}) {
  const { scope, windowMs, maxRequests, message } = options;

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = getClientKey(req, scope);
    const now = Date.now();
    const bucket = buckets.get(key) || { timestamps: [] };
    const recent = bucket.timestamps.filter((ts) => now - ts < windowMs);

    if (recent.length >= maxRequests) {
      const oldest = recent[0];
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error:
          message ||
          `Please pause for ${retryAfterSec} seconds before sending another submission.`,
      });
      return;
    }

    recent.push(now);
    bucket.timestamps = recent;
    buckets.set(key, bucket);
    next();
  };
}
