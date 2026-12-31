// server/apiApp.ts
import express from "express";
import cors from "cors";
import helmet from "helmet";

// server/routes/api.ts
import { Router } from "express";

// server/services/moderation.ts
import crypto from "crypto";
import { z } from "zod";
var BLOCKED_PATTERNS = [
  /\b(fuck|shit|bitch|asshole|cunt|nigger|faggot|kike|slut|whore|kill yourself|kys)\b/i,
  /(https?:\/\/\S+\s*){3,}/i,
  /([a-z0-9])\1{11,}/i
];
var CONSTELLATIONS = [
  "hope",
  "peace",
  "love",
  "courage",
  "wonder",
  "growth"
];
var JOURNEY_KEYS = [
  "peaceful",
  "ambitious",
  "love",
  "adventure",
  "learning",
  "fresh-start"
];
function sanitizeText(value) {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").replace(/<[^>]*>/g, "").replace(/\n{4,}/g, "\n\n\n").trim();
}
function sanitizeSingleLine(value) {
  return sanitizeText(value).replace(/\s+/g, " ").trim();
}
function checkModeration(text) {
  for (const pattern of BLOCKED_PATTERNS) {
    if (pattern.test(text)) {
      return {
        allowed: false,
        reason: "Please keep your words kind, respectful, and free of spam or links so everyone feels welcome in 2027."
      };
    }
  }
  return { allowed: true };
}
function generateSecureToken(byteLength = 24) {
  return crypto.randomBytes(byteLength).toString("base64url");
}
function generateWishId() {
  return `wish_${crypto.randomBytes(12).toString("base64url")}`;
}
function generateSecretCode() {
  return crypto.randomBytes(18).toString("base64url");
}
var wishInputSchema = z.object({
  displayName: z.string().max(60).optional().default(""),
  message: z.string().min(3, "Please share a wish of at least 3 characters.").max(300, "Wishes can be up to 300 characters."),
  isAnonymous: z.boolean().optional().default(false),
  constellation: z.enum(CONSTELLATIONS).optional().default("hope")
});
var futureLetterInputSchema = z.object({
  name: z.string().min(1, "Please include your name.").max(80, "Name can be up to 80 characters."),
  hopes: z.string().min(5, "Share at least a short sentence about your hopes.").max(1500, "Hopes can be up to 1,500 characters."),
  goals: z.string().min(5, "Share at least a short sentence about your goals.").max(1500, "Goals can be up to 1,500 characters."),
  promise: z.string().min(5, "Share a personal promise of at least 5 characters.").max(1e3, "Promise can be up to 1,000 characters."),
  openDate: z.string().regex(/^$|^\d{4}-\d{2}-\d{2}$/, "Please select a valid date.").optional().default("")
});
var secretMessageInputSchema = z.object({
  senderName: z.string().max(80).optional().default(""),
  recipientName: z.string().max(80).optional().default(""),
  isAnonymous: z.boolean().optional().default(false),
  message: z.string().min(5, "Your message should be at least 5 characters.").max(1500, "Messages can be up to 1,500 characters.")
});
var journeyInputSchema = z.object({
  visitorName: z.string().min(1, "Please enter your name.").max(80),
  journeyKey: z.enum(JOURNEY_KEYS),
  personalWish: z.string().max(300).optional().default(""),
  goals: z.array(z.string().max(120)).max(6).optional().default([])
});
function pickStarPosition(seed) {
  const hash = crypto.createHash("sha256").update(seed).digest();
  const starX = Number((7 + hash[0] / 255 * 86).toFixed(2));
  const starY = Number((10 + hash[1] / 255 * 80).toFixed(2));
  const brightness = Number((0.6 + hash[2] / 255 * 0.4).toFixed(2));
  return { starX, starY, brightness };
}

// server/controllers/sanctuaryController.ts
function healthCheck(_req, res) {
  res.json({
    status: "ok",
    year: 2027,
    serverTime: (/* @__PURE__ */ new Date()).toISOString()
  });
}
function prepareWish(req, res) {
  const parsed = wishInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || "Please check your wish and try again."
    });
    return;
  }
  const isAnonymous = Boolean(parsed.data.isAnonymous);
  const cleanName = isAnonymous ? "Anonymous" : sanitizeSingleLine(parsed.data.displayName) || "Anonymous";
  const cleanMessage = sanitizeText(parsed.data.message);
  if (cleanMessage.length < 3 || cleanMessage.length > 300) {
    res.status(400).json({ error: "Wishes must be between 3 and 300 characters." });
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
      isAnonymous: cleanName === "Anonymous",
      isPublic: true,
      constellation: parsed.data.constellation,
      starX,
      starY,
      brightness
    }
  });
}
function prepareFutureLetter(req, res) {
  const parsed = futureLetterInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || "Please complete all fields of your letter."
    });
    return;
  }
  const name = sanitizeSingleLine(parsed.data.name).slice(0, 80);
  const hopes = sanitizeText(parsed.data.hopes).slice(0, 1500);
  const goals = sanitizeText(parsed.data.goals).slice(0, 1500);
  const promise = sanitizeText(parsed.data.promise).slice(0, 1e3);
  if (name.length < 1 || hopes.length < 5 || goals.length < 5 || promise.length < 5) {
    res.status(400).json({
      error: "Please write a little more in each reflection field before sealing your letter."
    });
    return;
  }
  const modCheck = checkModeration(`${name} ${hopes} ${goals} ${promise}`);
  if (!modCheck.allowed) {
    res.status(422).json({ error: modCheck.reason });
    return;
  }
  const token = generateSecureToken(24);
  const openDate = parsed.data.openDate && /^\d{4}-\d{2}-\d{2}$/.test(parsed.data.openDate) ? parsed.data.openDate : "";
  res.status(200).json({
    token,
    data: {
      name,
      hopes,
      goals,
      promise,
      openDate,
      tokenHash: token
    }
  });
}
function prepareSecretMessage(req, res) {
  const parsed = secretMessageInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || "Please check your message and try again."
    });
    return;
  }
  const isAnonymous = Boolean(parsed.data.isAnonymous);
  const senderName = isAnonymous ? "Anonymous" : sanitizeSingleLine(parsed.data.senderName).slice(0, 80) || "Anonymous";
  const recipientName = sanitizeSingleLine(parsed.data.recipientName).slice(0, 80);
  const message = sanitizeText(parsed.data.message).slice(0, 1500);
  if (message.length < 5) {
    res.status(400).json({ error: "Please write a message of at least 5 characters." });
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
      isAnonymous: senderName === "Anonymous",
      message,
      accessCode
    }
  });
}
function prepareJourney(req, res) {
  const parsed = journeyInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || "Please check your journey details."
    });
    return;
  }
  const visitorName = sanitizeSingleLine(parsed.data.visitorName).slice(0, 80) || "Traveler";
  const personalWish = sanitizeText(parsed.data.personalWish).slice(0, 300);
  const goals = parsed.data.goals.map((g) => sanitizeSingleLine(g).slice(0, 120)).filter(Boolean).slice(0, 6);
  const modCheck = checkModeration(`${visitorName} ${personalWish} ${goals.join(" ")}`);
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
      isPublic: true
    }
  });
}

// server/middleware/rateLimit.ts
var buckets = /* @__PURE__ */ new Map();
var CLEANUP_INTERVAL_MS = 5 * 60 * 1e3;
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets.entries()) {
    const active = bucket.timestamps.filter((ts) => now - ts < 15 * 60 * 1e3);
    if (active.length === 0) {
      buckets.delete(key);
    } else {
      bucket.timestamps = active;
    }
  }
}, CLEANUP_INTERVAL_MS).unref();
function getClientKey(req, scope) {
  const forwarded = req.headers["x-forwarded-for"];
  const ip = typeof forwarded === "string" ? forwarded.split(",")[0].trim() : req.socket.remoteAddress || "unknown";
  return `${scope}:${ip}`;
}
function createRateLimiter(options) {
  const { scope, windowMs, maxRequests, message } = options;
  return (req, res, next) => {
    const key = getClientKey(req, scope);
    const now = Date.now();
    const bucket = buckets.get(key) || { timestamps: [] };
    const recent = bucket.timestamps.filter((ts) => now - ts < windowMs);
    if (recent.length >= maxRequests) {
      const oldest = recent[0];
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1e3));
      res.setHeader("Retry-After", String(retryAfterSec));
      res.status(429).json({
        error: message || `Please pause for ${retryAfterSec} seconds before sending another submission.`
      });
      return;
    }
    recent.push(now);
    bucket.timestamps = recent;
    buckets.set(key, bucket);
    next();
  };
}

// server/routes/api.ts
var apiRouter = Router();
apiRouter.get("/health", healthCheck);
apiRouter.post(
  "/wishes/prepare",
  createRateLimiter({
    scope: "wishes",
    windowMs: 60 * 1e3,
    maxRequests: 8,
    message: "You have added several stars recently. Please wait a moment before sending another wish."
  }),
  prepareWish
);
apiRouter.post(
  "/letters/prepare",
  createRateLimiter({
    scope: "letters",
    windowMs: 5 * 60 * 1e3,
    maxRequests: 10,
    message: "Please wait a few minutes before sealing another letter."
  }),
  prepareFutureLetter
);
apiRouter.post(
  "/secrets/prepare",
  createRateLimiter({
    scope: "secrets",
    windowMs: 5 * 60 * 1e3,
    maxRequests: 12,
    message: "Please pause briefly before sealing another secret note."
  }),
  prepareSecretMessage
);
apiRouter.post(
  "/journeys/prepare",
  createRateLimiter({
    scope: "journeys",
    windowMs: 60 * 1e3,
    maxRequests: 15
  }),
  prepareJourney
);
var api_default = apiRouter;

// server/apiApp.ts
function isAllowedOrigin(origin) {
  if (!origin) return true;
  const allowedOrigins = (process.env.CORS_ORIGIN || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (allowedOrigins.includes(origin)) return true;
  try {
    const parsed = new URL(origin);
    if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") return true;
    if (parsed.hostname.endsWith(".run.app")) return true;
    if (parsed.hostname.endsWith(".vercel.app")) return true;
  } catch {
    return false;
  }
  return allowedOrigins.length === 0;
}
function attachApiMiddleware(app) {
  app.set("trust proxy", 1);
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: false,
      crossOriginResourcePolicy: false,
      originAgentCluster: false,
      frameguard: false
    })
  );
  const corsOptions = {
    origin: (origin, callback) => {
      callback(null, isAllowedOrigin(origin));
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    optionsSuccessStatus: 204
  };
  app.use("/api", cors(corsOptions));
  app.options("/api/*", cors(corsOptions));
  app.use(express.json({ limit: "64kb" }));
  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && typeof err === "object" && err !== null && "status" in err && err.status === 400) {
      res.status(400).json({ error: "Invalid request format. Please refresh the page and try again." });
      return;
    }
    next(err);
  });
  app.use("/api", api_default);
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });
}
function attachErrorHandler(app) {
  app.use((err, _req, res, _next) => {
    console.error("Unhandled server error:", err);
    if (res.headersSent) return;
    res.status(500).json({ error: "Something unexpected happened. Please try again." });
  });
}
function createApiApp() {
  const app = express();
  attachApiMiddleware(app);
  attachErrorHandler(app);
  return app;
}
var apiApp = createApiApp();
var apiApp_default = apiApp;
export {
  attachApiMiddleware,
  attachErrorHandler,
  createApiApp,
  apiApp_default as default,
  isAllowedOrigin
};
