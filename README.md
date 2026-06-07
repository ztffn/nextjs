# FINN Bilswipe

A mobile-first mini web app for reviewing saved [FINN](https://www.finn.no) used-car ads
in a Tinder-style swipe interface. Import a list of FINN ad URLs, scrape each car's
metadata and full gallery, and swipe through them — like, reject, or shortlist.

No Supabase. No auth. No database. **JSON-only persistence** (`data/cars.json`).

## Stack

Next.js (App Router) · React · TypeScript · Tailwind · Framer Motion · Cheerio · Zod ·
Playwright (optional render path for the importer).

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

Verdicts and notes are persisted to `data/cars.json` via
`POST /api/cars/[finnId]/verdict` and `POST /api/cars/[finnId]/notes`.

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

`data/cars.json` is the single source of truth — see `lib/types.ts` for the full Zod
schema. Verdicts are `"unseen" | "liked" | "rejected" | "maybe"`.

## Credits

The swipe-deck drag physics are adapted from
[`almond-bongbong/react-swipe-deck`](https://github.com/almond-bongbong/react-swipe-deck)
(MIT) — re-implemented as a Next.js client component in `components/SwipeDeck.tsx` and
extended with an up-swipe (Maybe), undo, tap-to-open, and verdict persistence.
