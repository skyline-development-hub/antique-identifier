# Batch Antique Identifier

AI-powered antique identification, authentication, and pricing. Upload photos of your items and get expert-level analysis including maker identification, condition grading, eBay listing copy, and market-based pricing.

**Live:** [antique-identifier-zeta.vercel.app](https://antique-identifier-zeta.vercel.app)

## What It Does

1. **Upload photos** of antique items (up to 5 per item, multiple items in a batch)
2. **AI analyzes** each item: identifies maker, period, materials, style, and condition
3. **Web search** finds comparable sales, auction results, and catalog matches
4. **You review** matches — approve the ones that match your item
5. **AI refines** its analysis using confirmed match data for more accurate identification and pricing
6. **Get results**: identification, authentication notes, eBay listing copy, and pricing (low/mid/high)

## Architecture

```
Browser (React client component)
  |
  |  base64 images + JSON
  v
Next.js API Routes (server-side)
  |
  |  lib/ai.ts provider abstraction
  v
Anthropic API  OR  Google Gemini API
(Claude Sonnet 4)   (Gemini 2.0 Flash)
```

### Project Structure

```
antique-identifier/
├── app/
│   ├── layout.tsx              # Root layout (Geist font, metadata)
│   ├── page.tsx                # Renders the main component
│   ├── globals.css             # Tailwind 4 imports
│   └── api/
│       ├── analyze/route.ts    # POST: multi-image vision analysis
│       ├── search/route.ts     # POST: web search for comparable items
│       └── refine/route.ts     # POST: refine analysis with approved matches
├── components/
│   └── antique-identifier.tsx  # Main client component (~750 lines)
│                               #   ItemCard - individual item in queue
│                               #   ResultsPanel - tabbed results display
│                               #   AntiqueIdentifierBatch - state & orchestration
├── lib/
│   └── ai.ts                  # Provider abstraction (Anthropic / Gemini)
├── .env.example               # Required environment variables
├── next.config.ts
├── package.json
└── tsconfig.json
```

### Data Flow

```
User uploads photos
       │
       ▼
createItem() ─── stores File objects + preview URLs in state
       │
       ▼
processQueue() ─── iterates pending items sequentially
       │
       ├─► analyzeItem()
       │     Client: resizeImage() compresses to 1500px JPEG
       │     Client: POST /api/analyze with base64 array
       │     Server: lib/ai.ts → generateWithImages() → parse JSON
       │
       ├─► searchForMatches()
       │     Client: POST /api/search with first image + identification
       │     Server: lib/ai.ts → generateWithImagesAndSearch() → parse JSON
       │     (Anthropic: web_search tool / Gemini: googleSearch grounding)
       │
       └─► If matches found → status = REVIEW (pauses queue)
             User approves/rejects matches
             │
             └─► handleConfirmMatches()
                   Client: POST /api/refine with images + original + approved matches
                   Server: lib/ai.ts → generateWithImages() → parse JSON
                   Status → COMPLETED
```

### Status Machine

```
PENDING ──► PROCESSING ──► SEARCHING ──► REVIEW ──► REFINING ──► COMPLETED
                │                          │
                └──► ERROR                 └──► COMPLETED (skip matches)
```

## Setup

### Prerequisites

- Node.js 20+
- An API key from **Anthropic** or **Google AI Studio**

### Local Development

```bash
git clone https://github.com/skyline-development-hub/antique-identifier.git
cd antique-identifier
npm install
cp .env.example .env.local
```

Edit `.env.local` with your API key:

```env
# Pick ONE:
ANTHROPIC_API_KEY=sk-ant-...
# or
GEMINI_API_KEY=AIza...
```

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment Variables

| Variable | Required | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | One of these | Anthropic API key (uses Claude Sonnet 4) |
| `GEMINI_API_KEY` | is required | Google AI API key (uses Gemini 2.0 Flash) |
| `AI_PROVIDER` | No | Force provider: `anthropic` or `gemini`. Auto-detects if not set. |

Provider priority when `AI_PROVIDER` is not set: Anthropic > Gemini.

### Deploy to Vercel

The repo is connected to Vercel and auto-deploys on push to `main`. To set up from scratch:

```bash
npx vercel link
npx vercel env add ANTHROPIC_API_KEY  # or GEMINI_API_KEY
npx vercel deploy --prod
```

## API Routes

All routes accept POST with JSON body and return JSON. `maxDuration = 120` (2 minutes) on all routes.

### `POST /api/analyze`

Analyzes item photos and returns full identification, authentication, condition, listing, and pricing.

**Request:**
```json
{
  "images": [
    { "base64": "...", "mediaType": "image/jpeg" }
  ]
}
```

**Response:** Full analysis object with `identification`, `authentication`, `condition`, `listing`, `pricing` sections.

### `POST /api/search`

Searches the web for comparable items using the first image and identification data.

**Request:**
```json
{
  "image": { "base64": "...", "mediaType": "image/jpeg" },
  "identification": {
    "item_name": "...",
    "maker": "...",
    "period": "...",
    "pattern_or_model": "..."
  }
}
```

**Response:** `{ matches: [...], search_summary, refined_identification }`.

### `POST /api/refine`

Refines the original analysis using user-approved web matches.

**Request:**
```json
{
  "images": [{ "base64": "...", "mediaType": "image/jpeg" }],
  "originalResult": { "identification": {...}, "pricing": {...} },
  "approvedMatches": [{ "title": "...", "source": "...", "description": "..." }]
}
```

**Response:** Same structure as `/api/analyze` but refined with match data.

## Tech Stack

- **Next.js 16** (App Router, Turbopack)
- **React 19** (client components for interactive UI)
- **Tailwind CSS 4**
- **Anthropic SDK** / **Google Generative AI SDK** (server-side only)
- **Lucide React** (icons)
- **Vercel** (hosting, serverless functions)

## Key Design Decisions

- **Server-side API routes**: API keys never reach the browser. All AI calls go through `/api/*` route handlers.
- **Client-side image compression**: `resizeImage()` uses canvas to cap at 1500px and JPEG-compress before base64 encoding. Keeps payloads under Vercel's limits.
- **Sequential queue processing**: Items process one at a time to avoid rate limits and keep costs predictable.
- **Human-in-the-loop review**: The search step pauses for user review rather than auto-accepting matches, ensuring refinement quality.
- **Provider abstraction**: `lib/ai.ts` makes it trivial to swap between Anthropic and Gemini without touching routes or UI.
