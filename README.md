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
---
Optional reflection text (Markdown) shown under the quote.
```

The file name is the URL: `/moments/<slug>/`. Newest `date` shows first.

## Run locally

```sh
npm install
npm run db:local   # once, creates the local Amen table
npm run dev        # http://localhost:8787
npm test           # Amen API tests
```

## Deploy

```sh
npm run deploy     # build, apply D1 migrations, deploy the Worker
```

Or connect this repo in Cloudflare Workers Builds with build command `npm run build` and deploy command `npx wrangler d1 migrations apply jesus-moments --remote && npx wrangler deploy`.

## Amen API

- `GET /api/amen` → `{ "<slug>": count, ... }`
- `POST /api/amen` with `{ "slug": "<slug>" }` → `{ slug, count }` (404 if the post does not exist)

One Amen per visitor per post is remembered in the browser (localStorage), not enforced on the server.
