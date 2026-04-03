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
4. Add the corresponding client-side function in `components/antique-identifier.tsx`
5. Wire it into the `processQueue()` flow and add any new status values to `STATUS`

## Modifying the AI Prompts

The prompts live in each route file (`app/api/*/route.ts`), not in `lib/ai.ts`. The provider abstraction only handles the API transport, not prompt content.

## Component Structure

`components/antique-identifier.tsx` contains everything in one file by design. Sub-components (`ItemCard`, `ResultsPanel`) are internal — not exported. Only `AntiqueIdentifierBatch` is the public export used by `app/page.tsx`.

## API Response Contract

All three API routes return JSON that the client expects to match the schema defined in the analyze prompt. If you change the prompt schema, also update:
- The `ResultsPanel` component which renders each field
- The `ItemCard` component which reads `result.identification.item_name` and `result.pricing.mid`
