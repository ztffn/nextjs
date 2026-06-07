# FINN Bilswipe

A mobile-first mini web app for reviewing saved [FINN](https://www.finn.no) used-car ads
in a Tinder-style swipe interface. Import a list of FINN ad URLs, scrape each car's
metadata and full gallery, and swipe through them — like, reject, or shortlist.

The car catalogue is a static, version-controlled JSON seed (`data/cars.json`); the
verdicts and notes you and your partner make are stored in a small **shared Redis DB**
so the list stays in sync across devices (no auth — one shared list).

## Stack

Next.js (App Router) · React · TypeScript · Tailwind · Framer Motion · Cheerio · Zod ·
Playwright (optional render path for the importer) · Redis (Upstash REST) for shared state.

## Getting started

```bash
pnpm install
pnpm dev          # http://localhost:3000  → redirects to /swipe
```

## Routes

| Route            | Description                                      |
| ---------------- | ------------------------------------------------ |
| `/`              | Redirects to `/swipe`                            |
| `/swipe`         | Tinder-style swipe deck                          |
| `/car/[finnId]`  | Detailed car profile (gallery, specs, notes)     |
| `/list`          | All cars grouped by verdict                      |

### Interactions

- **Swipe right / ♥** → Like
- **Swipe left / ✕** → Reject
- **Swipe up / ☆** → Maybe (shortlist)
- **Tap a card** → open the detailed profile
- **↩ / `z`** → Undo the last swipe
- Arrow keys also drive the deck on desktop.

Verdicts and notes are read from `GET /api/state` and written via
`POST /api/cars/[finnId]/verdict` and `POST /api/cars/[finnId]/notes`. The client
re-fetches shared state when the window regains focus, so your partner's changes show up.

## Importing FINN ads

1. Put one FINN ad URL per line in `data/finn-urls.txt` (short `…/466076292` or full
   `…/mobility/item/466076292` forms both work).
2. Run the importer:

   ```bash
   pnpm import:finn
   ```

The importer fetches each public ad page, extracts metadata + **every gallery image**,
validates required fields, and merges into `data/cars.json` — **preserving existing
verdicts and notes**. It fails loudly if an ad ends up with zero images.

- FINN ad pages embed the full gallery and spec sheet in their server-rendered HTML, so
  a plain HTTP fetch is used by default. Set `IMPORT_RENDER=1 pnpm import:finn` to render
  with Playwright instead.
- `data/finn-list.json` (captured from a shared favourites list) is used as a fallback so
  a car still imports with its core facts + cover image if its detail page can't be fetched.

## Data model

`data/cars.json` is the read-only car catalogue (the importer writes it) — see
`lib/types.ts` for the full Zod schema. Verdicts are
`"unseen" | "liked" | "rejected" | "maybe"`. Per-list state (verdicts + notes) lives in
the shared DB, keyed by `finnId` (see `lib/db.ts`).

## Persistence & deployment

State is stored in Redis over its REST API so it's shared across everyone using the app.
Locally, with **no env vars set**, it falls back to a JSON file at `data/state.json` —
the app runs with zero setup.

To deploy to **Vercel** or **Netlify** with shared state:

1. Create a free Redis database at [upstash.com](https://upstash.com) (works on both hosts).
2. Set these environment variables on the host (see `.env.example`):

   ```
   UPSTASH_REDIS_REST_URL=...
   UPSTASH_REDIS_REST_TOKEN=...
   ```

   (On Vercel you can instead add the **KV** integration, which sets
   `KV_REST_API_URL` / `KV_REST_API_TOKEN` automatically — both are picked up.)
3. Deploy:
   - **Vercel** — import the repo; zero config (App Router + route handlers are detected).
   - **Netlify** — `netlify.toml` is included and uses `@netlify/plugin-nextjs`.

No login is required — anyone with the URL shares the same list, which is what you want
for reviewing cars together.

## Credits

The swipe-deck drag physics are adapted from
[`almond-bongbong/react-swipe-deck`](https://github.com/almond-bongbong/react-swipe-deck)
(MIT) — re-implemented as a Next.js client component in `components/SwipeDeck.tsx` and
extended with an up-swipe (Maybe), undo, tap-to-open, and verdict persistence.
