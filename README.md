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
image: ./images/come-unto-me.jpg   # optional
imageAlt: Jesus teaching by the sea   # optional
---
Optional reflection text (Markdown) shown under the quote.
```

The file name is the URL: `/moments/<slug>/`. Newest `date` shows first.

Put photos in `src/content/posts/images/`. Any size or shape works: they are cropped and resized automatically to 2:3 on the cards and 16:9 on the post page (WebP). Posts without an image show a plain placeholder.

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

## Reactions API (Amen / Thank you God)

- `GET /api/react?slug=<slug>` → `{ amen, thanks }`
- `POST /api/react` with `{ "slug": "<slug>", "type": "amen" | "thanks" }` → `{ slug, type, count }` (404 if the post does not exist)

The buttons are only on the single post page. One tap per visitor per button is remembered in the browser (localStorage), not enforced on the server.
