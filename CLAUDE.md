# Antique Identifier

Batch antique identification app: Next.js 16 + Anthropic/Gemini vision APIs.

## Quick Reference

- **Stack**: Next.js 16 (App Router), React 19, Tailwind 4, TypeScript
- **AI providers**: Anthropic (Claude Sonnet 4) or Google Gemini (2.0 Flash) via `lib/ai.ts`
- **Deployment**: Vercel (auto-deploy from `main`), serverless functions with 120s timeout
- **Live URL**: https://antique-identifier-zeta.vercel.app

## Project Layout

```
app/page.tsx                    → renders AntiqueIdentifierBatch component
app/api/analyze/route.ts        → multi-image vision analysis (POST)
app/api/search/route.ts         → web search for comparable items (POST)
app/api/refine/route.ts         → refine analysis with approved matches (POST)
components/antique-identifier.tsx → all UI (ItemCard, ResultsPanel, main component)
lib/ai.ts                       → provider abstraction: generateWithImages(), generateWithImagesAndSearch()
```

## Architecture Rules

- **All AI calls go through server-side routes** (`app/api/*/route.ts`). Never call AI providers from client code.
- **`lib/ai.ts`** is the single point for provider logic. Routes call `generateWithImages()` or `generateWithImagesAndSearch()` and parse the returned text as JSON.
- **Provider detection**: `AI_PROVIDER` env var > `ANTHROPIC_API_KEY` > `GEMINI_API_KEY`.
- **Images are compressed client-side** via `resizeImage()` before sending (1500px max, JPEG). Do not send raw File objects to API routes.
- **All three routes** export `maxDuration = 120` for Vercel serverless timeout.

## Working With This Codebase

- The main component (`components/antique-identifier.tsx`) is a single `"use client"` file with three sub-components: `ItemCard`, `ResultsPanel`, and the exported `AntiqueIdentifierBatch`.
- State is managed with React `useState`/`useRef` in the main component. No external state library.
- The processing queue is sequential (one item at a time) to respect API rate limits.
- The status machine: `PENDING → PROCESSING → SEARCHING → REVIEW → REFINING → COMPLETED` (or `ERROR` from any processing state).

## Build & Dev

```bash
npm run dev      # local dev server (turbopack)
npm run build    # production build
npm run lint     # eslint
```

## Environment Variables

Set ONE of: `ANTHROPIC_API_KEY` or `GEMINI_API_KEY`. Optional: `AI_PROVIDER` to force a provider.

@AGENTS.md
