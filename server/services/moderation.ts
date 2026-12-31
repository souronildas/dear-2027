import crypto from 'crypto';
import { z } from 'zod';

const BLOCKED_PATTERNS: RegExp[] = [
  /\b(fuck|shit|bitch|asshole|cunt|nigger|faggot|kike|slut|whore|kill yourself|kys)\b/i,
  /(https?:\/\/\S+\s*){3,}/i,
  /([a-z0-9])\1{11,}/i,
];

export const CONSTELLATIONS = [
  'hope',
  'peace',
  'love',
  'courage',
  'wonder',
  'growth',
] as const;

export const JOURNEY_KEYS = [
  'peaceful',
  'ambitious',
  'love',
  'adventure',
  'learning',
  'fresh-start',
] as const;

export function sanitizeText(value: string): string {
  return value
    // Remove ASCII control characters except newlines and tabs
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    // Strip angle-bracket HTML tags to keep plain prose safe
    .replace(/<[^>]*>/g, '')
    // Collapse excessive blank lines
    .replace(/\n{4,}/g, '\n\n\n')
    .trim();
}

export function sanitizeSingleLine(value: string): string {
  return sanitizeText(value).replace(/\s+/g, ' ').trim();
}

export function checkModeration(text: string): { allowed: boolean; reason?: string } {
  for (const pattern of BLOCKED_PATTERNS) {
    if (pattern.test(text)) {
      return {
        allowed: false,
        reason:
          'Please keep your words kind, respectful, and free of spam or links so everyone feels welcome in 2027.',
      };
    }
  }
  return { allowed: true };
}

export function generateSecureToken(byteLength = 24): string {
  return crypto.randomBytes(byteLength).toString('base64url');
}

export function generateWishId(): string {
  return `wish_${crypto.randomBytes(12).toString('base64url')}`;
}

export function generateSecretCode(): string {
  return crypto.randomBytes(18).toString('base64url');
}

export const wishInputSchema = z.object({
  displayName: z.string().max(60).optional().default(''),
  message: z.string().min(3, 'Please share a wish of at least 3 characters.').max(300, 'Wishes can be up to 300 characters.'),
  isAnonymous: z.boolean().optional().default(false),
  constellation: z.enum(CONSTELLATIONS).optional().default('hope'),
});

export const futureLetterInputSchema = z.object({
  name: z.string().min(1, 'Please include your name.').max(80, 'Name can be up to 80 characters.'),
  hopes: z.string().min(5, 'Share at least a short sentence about your hopes.').max(1500, 'Hopes can be up to 1,500 characters.'),
  goals: z.string().min(5, 'Share at least a short sentence about your goals.').max(1500, 'Goals can be up to 1,500 characters.'),
  promise: z.string().min(5, 'Share a personal promise of at least 5 characters.').max(1000, 'Promise can be up to 1,000 characters.'),
  openDate: z
    .string()
    .regex(/^$|^\d{4}-\d{2}-\d{2}$/, 'Please select a valid date.')
    .optional()
    .default(''),
});

export const secretMessageInputSchema = z.object({
  senderName: z.string().max(80).optional().default(''),
  recipientName: z.string().max(80).optional().default(''),
  isAnonymous: z.boolean().optional().default(false),
  message: z.string().min(5, 'Your message should be at least 5 characters.').max(1500, 'Messages can be up to 1,500 characters.'),
});

export const journeyInputSchema = z.object({
  visitorName: z.string().min(1, 'Please enter your name.').max(80),
  journeyKey: z.enum(JOURNEY_KEYS),
  personalWish: z.string().max(300).optional().default(''),
  goals: z.array(z.string().max(120)).max(6).optional().default([]),
});

export function pickStarPosition(seed: string): { starX: number; starY: number; brightness: number } {
  const hash = crypto.createHash('sha256').update(seed).digest();
  // Map nicely inside safe visual canvas bounds (5..95 horizontal, 8..92 vertical)
  const starX = Number((7 + (hash[0] / 255) * 86).toFixed(2));
  const starY = Number((10 + (hash[1] / 255) * 80).toFixed(2));
  const brightness = Number((0.6 + (hash[2] / 255) * 0.4).toFixed(2));
  return { starX, starY, brightness };
}
