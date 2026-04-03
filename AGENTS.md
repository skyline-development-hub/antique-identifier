<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Antique Identifier — Agent Guidelines

## Adding a New AI Provider

1. Add the SDK to `package.json`
2. Add a new branch in `lib/ai.ts` — implement both `generateWithImages()` and `generateWithImagesAndSearch()` for the new provider
3. Update `detectProvider()` to check for the new provider's env var
4. Update `.env.example` and README environment variables table
5. The routes (`app/api/*/route.ts`) should NOT need changes — they only call the `lib/ai.ts` functions

## Adding a New Analysis Step

1. Create a new route in `app/api/<step>/route.ts`
2. Use `generateWithImages()` or `generateWithImagesAndSearch()` from `lib/ai.ts`
3. Export `maxDuration = 120`
4. Add auth check using `requireAuth()` pattern from `app/api/items/route.ts` if the endpoint should be protected
5. Add the corresponding client-side function in `components/antique-identifier.tsx`
6. Wire it into the `processQueue()` flow and add any new status values to `STATUS`

## Modifying the AI Prompts

The prompts live in each route file (`app/api/*/route.ts`), not in `lib/ai.ts`. The provider abstraction only handles the API transport, not prompt content.

## Component Structure

`components/antique-identifier.tsx` contains everything in one file by design. Sub-components (`ItemCard`, `ResultsPanel`) are internal — not exported. Only `AntiqueIdentifierBatch` is the public export used by `app/page.tsx`.

## Persistence Layer

- `lib/storage.ts` handles all Vercel Blob operations: `loadItems()`, `saveItems()`, `upsertItem()`, `removeItem()`
- Items are stored as a single `antique-items.json` blob with `allowOverwrite: true`
- The client persists items via `/api/items` (GET/POST/DELETE) — all protected by auth when `SITE_PASSWORD` is set
- Thumbnails (300px base64 JPEG) are generated client-side and stored alongside each persisted item
- If `BLOB_READ_WRITE_TOKEN` is unset, storage functions return empty arrays gracefully

## Authentication

- `lib/auth.ts` provides `getAuthToken()` (SHA-256 hash of password) and `isValidToken()`
- `app/page.tsx` checks the auth cookie server-side and redirects to `/login` if invalid
- `/api/items` routes check auth via `requireAuth()` helper
- When `SITE_PASSWORD` is unset, all auth checks are bypassed — useful for local dev
- The cookie is httpOnly, 30-day expiry, set by `/api/auth`

## Design System

The visual layer uses a custom earth-tone design system defined in `app/globals.css`:
- Tailwind `@theme inline` tokens for all colors
- Custom CSS classes for cards, buttons, inputs, tabs, badges, info boxes
- Fonts loaded via `next/font/google` in `app/layout.tsx`
- Do NOT use generic Tailwind colors (gray, blue, amber, etc.) — use the custom palette (umber, sienna, sage, etc.)

## API Response Contract

All three AI routes return JSON that the client expects to match the schema defined in the analyze prompt. If you change the prompt schema, also update:
- The `ResultsPanel` component which renders each field
- The `ItemCard` component which reads `result.identification.item_name` and `result.pricing.mid`

## Related Projects

- **Landing page**: https://github.com/skyline-development-hub/antique-identifier-landing (deployed to https://antique-landing.vercel.app)
