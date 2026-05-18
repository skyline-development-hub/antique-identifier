# Antique Identifier

Batch antique identification app: Next.js 16 + Anthropic/Gemini vision APIs.

## Quick Reference

- **Stack**: Next.js 16 (App Router), React 19, Tailwind 4, TypeScript
- **AI providers**: Anthropic (Claude Sonnet 4) or Google Gemini (2.5 Flash) via `lib/ai.ts`
- **Storage**: Vercel Blob (`@vercel/blob`) for persisting completed items
- **Auth**: Simple password gate via `SITE_PASSWORD` env var + httpOnly cookie
- **Deployment**: Vercel (auto-deploy from `main`), serverless functions with 120s timeout
- **Live URL**: https://antique-identifier-zeta.vercel.app
- **Landing page**: https://antique-landing.vercel.app (separate repo)

## Project Layout

```
app/page.tsx                    → server component: auth check + renders AntiqueIdentifierBatch
app/login/page.tsx              → client component: password entry page
app/api/analyze/route.ts        → multi-image vision analysis (POST)
app/api/search/route.ts         → web search for comparable items (POST)
app/api/refine/route.ts         → refine analysis with approved matches (POST)
app/api/auth/route.ts           → password login, sets auth cookie (POST)
app/api/items/route.ts          → persisted items CRUD (GET/POST/DELETE)
app/api/log/route.ts            → auth-gated submissions log viewer (GET)
app/globals.css                 → earth-tone design system, texture overlays, card shadows
components/antique-identifier.tsx → all UI (ItemCard, ResultsPanel, main component)
lib/ai.ts                       → provider abstraction: generateWithImages(), generateWithImagesAndSearch()
lib/auth.ts                     → auth token generation and validation
lib/storage.ts                  → Vercel Blob read/write for persisted items
lib/logging.ts                  → submission logger: photos to Blob + records in submissions-log.json
```

## Architecture Rules

- **All AI calls go through server-side routes** (`app/api/*/route.ts`). Never call AI providers from client code.
- **`lib/ai.ts`** is the single point for provider logic. Routes call `generateWithImages()` or `generateWithImagesAndSearch()` and parse the returned text as JSON.
- **Provider detection**: `AI_PROVIDER` env var > `ANTHROPIC_API_KEY` > `GEMINI_API_KEY`.
- **Images are compressed client-side** via `resizeImage()` before sending (1500px max, JPEG). Do not send raw File objects to API routes.
- **All API routes** export `maxDuration = 120` for Vercel serverless timeout.
- **Persistence is best-effort**: if `BLOB_READ_WRITE_TOKEN` is not set, items are not persisted. The app still works as a stateless client.
- **Auth is optional**: if `SITE_PASSWORD` is not set, the app is accessible without login.
- **Submission logging**: every analyze/search/refine/login call is logged via `lib/logging.ts`. With Blob configured, photos are uploaded to `submissions/<date>/<id>/` and metadata (IP, UA, country, payload) goes into `submissions-log.json`. Without Blob, records `console.log` so they land in Vercel runtime logs. Read the log via `GET /api/log` (auth required).
- **Web Analytics**: `@vercel/analytics` + `@vercel/speed-insights` are mounted in the root layout. Enable Web Analytics in the Vercel dashboard for the project to start collecting pageview/visitor data.

## Working With This Codebase

- The main component (`components/antique-identifier.tsx`) is a single `"use client"` file with three sub-components: `ItemCard`, `ResultsPanel`, and the exported `AntiqueIdentifierBatch`.
- State is managed with React `useState`/`useRef`/`useEffect` in the main component. No external state library.
- On mount, the component fetches persisted items from `/api/items` and displays them alongside any locally queued items.
- The processing queue is sequential (one item at a time) to respect API rate limits.
- When an item completes, a thumbnail (300px JPEG) is generated and the item is persisted to Vercel Blob.
- The status machine: `PENDING → PROCESSING → SEARCHING → REVIEW → REFINING → COMPLETED` (or `ERROR` from any processing state).

## Design System

- **Fonts**: Cormorant Garamond (display/headings) + EB Garamond (body text) — thin serif aesthetic
- **Colors**: Earth-tone palette defined as Tailwind `@theme` tokens: parchment, linen, cream, sand, umber, sienna, walnut, sage, terracotta, rust, ochre, ivory
- **Texture**: SVG `feTurbulence` paper-grain overlay at 2.5% opacity, multi-layer box-shadows for card depth
- **Custom CSS classes**: `card-elevated`, `card-inset`, `card-results`, `btn-primary`, `btn-secondary`, `input-refined`, `tab-refined`, `info-box-*`, `detail-cell`, `match-card`, etc.

## Build & Dev

```bash
npm run dev      # local dev server (turbopack)
npm run build    # production build
npm run lint     # eslint
```

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | One of these | Anthropic API key (uses Claude Sonnet 4) |
| `GEMINI_API_KEY` | is required | Google AI API key (uses Gemini 2.5 Flash) |
| `AI_PROVIDER` | No | Force provider: `anthropic` or `gemini` |
| `SITE_PASSWORD` | No | Password for accessing the app. If unset, no auth required. |
| `BLOB_READ_WRITE_TOKEN` | No | Vercel Blob token for persisting items. If unset, items are session-only. |

@AGENTS.md
