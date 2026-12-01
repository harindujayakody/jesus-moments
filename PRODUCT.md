# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Astro (static output) deployed to Cloudflare Workers with static assets, plus a small Worker API backed by Cloudflare D1 for Amen counts. Repo: https://github.com/harindujayakody/jesus-moments

## Users

General public reading sayings of Jesus and prayers, often on a phone, in a short devotional moment.

## Product Purpose

"Jesus Moments": a collection of Jesus' sayings and prayers. Readers browse a listing, open a single post, and respond with "Amen".

## Capabilities and Constraints

- Posts are Markdown files in the repo (`src/content/posts/`); publishing = git push, Cloudflare rebuilds.
- Two post kinds: Saying and Prayer.
- Amen button on each single post: public total count, one Amen per visitor per post (remembered in the visitor's browser; not a hard guarantee).
- No accounts, no admin UI.

## Brand Commitments

- Name: Jesus Moments.
- Fonts: Poppins and Jost (user-specified, binding).
- Listing uses a 2-column card grid (user-specified, binding).

## Evidence on Hand

No real content supplied yet. Seed posts use public-domain scripture text (KJV); do not invent quotes attributed to Jesus.

## Product Principles

1. Scripture first: the words carry the page; nothing competes with them.
2. Quiet and respectful: no gamification beyond the single Amen.
3. Fast everywhere: static pages, tiny JS only for Amen.
