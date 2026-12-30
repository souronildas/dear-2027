# DEAR 2027

**A new chapter. A thousand possibilities. One beautiful beginning.**

DEAR 2027 is an immersive, cinematic New Year experience built with React, TypeScript, Tailwind CSS, Framer Motion, Express, and Cloud Firestore.

## Features

1. **Welcome** — Live visitor-timezone countdown to January 1, 2027, personalized greetings via `/?to=Name`, and a starry night canvas.
2. **Leave 2026 Behind** — Three quiet reflection prompts with skip support and an animated *Close the Chapter* transition.
3. **Open Your Letter** — Wax-sealed envelope opening into an archival cream letter with typewriter reveal.
4. **Letter to Your Future Self** — Server-validated, moderated letter saved with a unique unguessable token link, copy link, `.txt` download, and optional Google Sign-In sync.
5. **Shared Wish Constellation** — Interactive starry sky displaying real saved wishes as glowing stars, modal reading view, live wish count, random discovery, anonymous submissions, pagination, rate limiting, and moderation.
6. **Secret Messages** — Anonymous or named notes with unique access codes, clear link-sharing privacy notice, and recipient reading page (`/secret/:code`).
7. **Personalized Journeys** — Six interactive themes (*Peaceful*, *Ambitious*, *Love*, *Adventure*, *Learning*, *Fresh Start*) with tailored reflections and selectable goals.
8. **Midnight Transformation** — Champagne-gold fireworks celebration activating automatically at midnight (plus instant preview and post-midnight support).
9. **Memory Card Generator** — Real client-side Canvas PNG generator producing high-resolution Instagram Story (`9:16`) and Post (`4:5`) keepsake cards with download and share actions.

## Architecture

- **Frontend (`src/`)**: React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Lucide React
- **Backend (`server.ts`, `server/`)**: Express API providing Zod validation, text sanitization, content moderation, sliding-window rate limiting, Helmet security headers, CORS control, and cryptographic token generation
- **Database (`firebase-blueprint.json`, `firestore.rules`)**: Cloud Firestore collections (`wishes`, `future_letters`, `secret_messages`, `journeys`) enforced by hardened security rules

## Development & Build Commands

```bash
# Install dependencies
npm install

# Run full-stack development server (Express + Vite on port 3000)
npm run dev

# Build production bundle
npm run build

# Start production server
npm start

# Type-check codebase
npm run lint
```

## Environment Variables

See `.env.example` for supported environment variables:

- `PORT` — Server listening port (default `3000`)
- `CORS_ORIGIN` — Optional comma-separated list of allowed origins
- `APP_URL` — Public URL of the deployed application
- `NODE_ENV` — `development` or `production`
