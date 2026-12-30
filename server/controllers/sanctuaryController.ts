import type { Request, Response } from 'express';
import {
  checkModeration,
  futureLetterInputSchema,
  generateSecretCode,
  generateSecureToken,
  generateWishId,
  journeyInputSchema,
  pickStarPosition,
  sanitizeSingleLine,
  sanitizeText,
  secretMessageInputSchema,
  wishInputSchema,
} from '../services/moderation.ts';

export function healthCheck(_req: Request, res: Response): void {
  res.json({
    status: 'ok',
    year: 2027,
    serverTime: new Date().toISOString(),
  });
}

export function prepareWish(req: Request, res: Response): void {
  const parsed = wishInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Please check your wish and try again.',
    });
    return;
  }

  const isAnonymous = Boolean(parsed.data.isAnonymous);
  const cleanName = isAnonymous
    ? 'Anonymous'
    : sanitizeSingleLine(parsed.data.displayName) || 'Anonymous';
  const cleanMessage = sanitizeText(parsed.data.message);

  if (cleanMessage.length < 3 || cleanMessage.length > 300) {
    res.status(400).json({ error: 'Wishes must be between 3 and 300 characters.' });
    return;
  }

  const modCheck = checkModeration(`${cleanName} ${cleanMessage}`);
  if (!modCheck.allowed) {
    res.status(422).json({ error: modCheck.reason });
    return;
  }

  const id = generateWishId();
  const { starX, starY, brightness } = pickStarPosition(`${id}:${cleanMessage}`);

  res.status(200).json({
    id,
    data: {
      displayName: cleanName.slice(0, 60),
      message: cleanMessage,
      isAnonymous: cleanName === 'Anonymous',
      isPublic: true,
      constellation: parsed.data.constellation,
      starX,
      starY,
      brightness,
    },
  });
}

export function prepareFutureLetter(req: Request, res: Response): void {
  const parsed = futureLetterInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Please complete all fields of your letter.',
    });
    return;
  }

  const name = sanitizeSingleLine(parsed.data.name).slice(0, 80);
  const hopes = sanitizeText(parsed.data.hopes).slice(0, 1500);
  const goals = sanitizeText(parsed.data.goals).slice(0, 1500);
  const promise = sanitizeText(parsed.data.promise).slice(0, 1000);

  if (name.length < 1 || hopes.length < 5 || goals.length < 5 || promise.length < 5) {
    res.status(400).json({
      error: 'Please write a little more in each reflection field before sealing your letter.',
    });
    return;
  }

  const modCheck = checkModeration(`${name} ${hopes} ${goals} ${promise}`);
  if (!modCheck.allowed) {
    res.status(422).json({ error: modCheck.reason });
    return;
  }

  const token = generateSecureToken(24);
  const openDate = parsed.data.openDate && /^\d{4}-\d{2}-\d{2}$/.test(parsed.data.openDate)
    ? parsed.data.openDate
    : '';

  res.status(200).json({
    token,
    data: {
      name,
      hopes,
      goals,
      promise,
      openDate,
      tokenHash: token,
    },
  });
}

export function prepareSecretMessage(req: Request, res: Response): void {
  const parsed = secretMessageInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Please check your message and try again.',
    });
    return;
  }

  const isAnonymous = Boolean(parsed.data.isAnonymous);
  const senderName = isAnonymous
    ? 'Anonymous'
    : sanitizeSingleLine(parsed.data.senderName).slice(0, 80) || 'Anonymous';
  const recipientName = sanitizeSingleLine(parsed.data.recipientName).slice(0, 80);
  const message = sanitizeText(parsed.data.message).slice(0, 1500);

  if (message.length < 5) {
    res.status(400).json({ error: 'Please write a message of at least 5 characters.' });
    return;
  }

  const modCheck = checkModeration(`${senderName} ${recipientName} ${message}`);
  if (!modCheck.allowed) {
    res.status(422).json({ error: modCheck.reason });
    return;
  }

  const accessCode = generateSecretCode();

  res.status(200).json({
    accessCode,
    data: {
      senderName,
      recipientName,
      isAnonymous: senderName === 'Anonymous',
      message,
      accessCode,
    },
  });
}

export function prepareJourney(req: Request, res: Response): void {
  const parsed = journeyInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Please check your journey details.',
    });
    return;
  }

  const visitorName = sanitizeSingleLine(parsed.data.visitorName).slice(0, 80) || 'Traveler';
  const personalWish = sanitizeText(parsed.data.personalWish).slice(0, 300);
  const goals = parsed.data.goals
    .map((g) => sanitizeSingleLine(g).slice(0, 120))
    .filter(Boolean)
    .slice(0, 6);

  const modCheck = checkModeration(`${visitorName} ${personalWish} ${goals.join(' ')}`);
  if (!modCheck.allowed) {
    res.status(422).json({ error: modCheck.reason });
    return;
  }

  const id = `jrny_${generateSecureToken(12)}`;

  res.status(200).json({
    id,
    data: {
      visitorName,
      journeyKey: parsed.data.journeyKey,
      personalWish,
      goals,
      isPublic: true,
    },
  });
}
