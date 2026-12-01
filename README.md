# Jesus Moments

Sayings of Jesus and prayers, with an Amen button on every post.

Astro (static pages) + one Cloudflare Worker (`worker/index.js`) for the Amen API + Cloudflare D1 for the counts.

## Add a post

Create `src/content/posts/<slug>.md`:

```md
---
title: Come unto me
kind: saying          # or: prayer
quote: Come unto me, all ye that labour and are heavy laden, and I will give you rest.
reference: Matthew 11:28
date: 2026-12-01
cardImage: ./images/come-unto-me-card.jpg   # 2:3, front page card (optional)
heroImage: ./images/come-unto-me-hero.jpg   # 16:9, post page (optional)
imageAlt: Jesus teaching by the sea   # optional
---
Optional reflection text (Markdown) shown under the quote.
```

The file name is the URL: `/moments/<slug>/`. Newest `date` shows first.

Put photos in `src/content/posts/images/`. Each post can have two: `cardImage` (2:3, e.g. 1200x1800) for the front-page card and `heroImage` (16:9, e.g. 1920x1080) for the post page. They are resized to WebP automatically (and center-cropped if the shape is off). If you give only one, it is used for both. Posts without any image show the saying as text.

## Social share image

- Front page (and posts without a hero): `public/og.jpg`, 1200x630, designed in `og/og-card.html` from `og/source.webp`.
- Each post: its `heroImage` (or `cardImage`), turned into a 1200x675 JPEG at build time.

To change the card, edit `og/og-card.html`, then re-render it with Edge or Chrome and convert to JPEG:

```powershell
& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 --virtual-time-budget=4000 --screenshot="$PWD\og\og.png" ("file:///" + ("$PWD\og\og-card.html" -replace '\\','/' -replace ' ','%20'))
ffmpeg -y -i og/og.png -q:v 3 public/og.jpg
```

WhatsApp and Facebook cache previews; after changing an image, re-scrape the URL in the Facebook Sharing Debugger.

## Run locally

```sh
npm install
npm run db:local   # once, creates the local Amen table
npm run dev        # http://localhost:8787
npm test           # Amen API tests
```

## Deploy

Live at https://miracle7.online (also https://jesus-moments.fbencrypt.workers.dev). Cloudflare account and D1 database ids are in `wrangler.jsonc`.

```sh
npm run deploy     # build, apply D1 migrations, deploy the Worker
```

Or connect this repo in Cloudflare Workers Builds with build command `npm run build` and deploy command `npx wrangler d1 migrations apply jesus-moments --remote && npx wrangler deploy`.

## Amen button

On each post the button reads "Click 3 Amen🙏" and counts down. Every click opens a copy of the post in a new tab and sends the old tab to `REDIRECT_URL`; the last click counts one Amen and shows the reward video. After the video, a Share on WhatsApp button sends the saying, reference and post link, then a random post the visitor hasn't finished opens (with its own 3-click countdown). Set both at the top of `src/scripts/amen.js`:

```js
const REDIRECT_URL = 'https://google.com';
const REWARD_VIDEO = ''; // YouTube link or '/reward.mp4' in public/; empty = placeholder
const WATCH_SECONDS = 10; // YouTube/placeholder: share unlocks after this; MP4 unlocks when it ends
const SHARE_MESSAGE = '🙏 _"{quote}"_\n_— {reference}_\n\nWatch this and say Amen🙏:\n{url}\n\n*Share this Message to 5 People to get Good News Tomorrow!* ✝️💗';
```

## Reactions API

- `GET /api/react?slug=<slug>` → `{ amen, thanks }`
- `POST /api/react` with `{ "slug": "<slug>", "type": "amen" | "thanks" }` → `{ slug, type, count }` (404 if the post does not exist)

The front end only uses `amen` now; `thanks` is still accepted by the API. The countdown is remembered in the browser (localStorage), not enforced on the server.
