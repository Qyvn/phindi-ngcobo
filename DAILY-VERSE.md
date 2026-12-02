# Daily verse

Public: home page card (hidden when there are no verses) and `/verse/` (verse, reflection, share, last 7 days).
Admin: `/ops/` → "Daily verses" tab (same OPS_PASSWORD).

## How it works
- `netlify/lib/verse-logic.mjs`: pure selection logic (unit tests: `node --test netlify/lib/verse-logic.test.mjs`).
  By Africa/Johannesburg date: a verse scheduled for today wins; otherwise the verse already served today;
  otherwise the next never-shown undated verse in queue order; when those run out, the verse shown longest ago
  (undated or past-dated). The first request each day records `shownOn`/`lastShown` and a `log[date] = id` entry.
- `netlify/functions/verse.mjs` (`/api/verse/today`, see `public/_redirects`): public JSON, CDN-cached 5 min.
  The page calls `?d=<SAST date>` so each day gets its own cache entry.
- `netlify/functions/ops-verses.mjs`: add/edit/delete/reorder (password-protected).
- Blobs store `verses`, key `state` = `{ verses: [...], log: { "YYYY-MM-DD": id } }`, read with strong consistency
  via `connectTv` / `verseStore()` in `netlify/lib/tv.mjs`.
- The queue only moves on days the site is visited (a day nobody opens the site doesn't use up a verse).
