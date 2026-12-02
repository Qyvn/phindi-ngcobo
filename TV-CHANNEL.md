# Phindi Ngcobo TV (members' channel)

Public page: `/tv/` (nav: "Watch"). Admin: `/ops/` → "TV videos" and "TV members" tabs (same OPS_PASSWORD).

## How it works
- `netlify/functions/tv.mjs` (`/api/tv/*`): catalogue, signup, login, logout, pay, play, me.
- `netlify/functions/payfast-itn.mjs` (`/api/payfast-itn`): PayFast ITN. Checks signature (with passphrase if set),
  merchant id, amount (149.00) and PayFast's `/eng/query/validate`. COMPLETE → active, paidUntil = now + 35 days;
  CANCELLED → cancelled. Stores the PayFast subscription token.
- `netlify/functions/ops-tv.mjs`: video catalogue (Blobs store `tv`, key `catalogue`) and members (Blobs store `members`).
- `netlify/lib/tv.mjs`: shared helpers (scrypt passwords, HMAC session cookie, PayFast signature, Bunny token).
- Until the catalogue has a video, `/tv/` shows sample episodes. Until Bunny env vars are set (or a video has no
  Bunny ID), playback uses public sample clips (DEMO mode).

## Environment variables (Netlify)
| Key | Now | Live |
| --- | --- | --- |
| PAYFAST_MODE | sandbox | live |
| PAYFAST_MERCHANT_ID | 10000100 (public sandbox) | Phindi's merchant ID |
| PAYFAST_MERCHANT_KEY | 46f0cd694581a (public sandbox) | Phindi's merchant key |
| PAYFAST_PASSPHRASE | not set (shared sandbox merchant has none) | Phindi's salt passphrase (required for subscriptions) |
| TV_SESSION_SECRET | set (random) | keep |
| TV_SITE_URL | https://phindi-ngcobo.netlify.app | her final domain if it changes |
| BUNNY_LIBRARY_ID | not set → demo | Bunny Stream library ID |
| BUNNY_TOKEN_KEY | not set → demo | Library → Security → Token authentication key |
| TV_PRICE (optional) | 149.00 | |
| BUNNY_EMBED_HOST (optional) | player.mediadelivery.net | |

Env changes take effect on the next deploy.
