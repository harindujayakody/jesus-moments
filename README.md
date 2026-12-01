# Jesus Moments

Sayings of Jesus and prayers, with an Amen button on every post. Live at https://miracle7.online.

Astro (server-rendered) on Cloudflare Workers, with:

- **D1** (`DB`): posts, site settings, Amen counts
- **R2** (`MEDIA`, bucket `jesus-moments-media`): post images, served at `/media/...`

## Admin: https://miracle7.online/admin

Sign in with the admin password. From there you can:

- **Add a post**: title (page heading, e.g. `John 3:16`), the saying text, a 2:3 card image (front page), a 16:9 post image (post page and share preview), and a YouTube Shorts link for the reward video. Images are cropped and resized in your browser before upload.
- **Delete a post** (removes its images and Amen count).
- **Change settings**: Amen button text (`*word*` = bold), clicks before the popup, redirect link, popup and share texts, the WhatsApp message (`{url}`, `{quote}`, `{reference}` are filled in), share button text, default video, fallback watch time.

Set or change the admin password (you type it; it is stored as a Cloudflare secret):

```powershell
$env:XDG_CONFIG_HOME = "$env:USERPROFILE\.wrangler-randeepana"; npx wrangler secret put ADMIN_PASSWORD
```

Changing it signs everyone out.

## How the Amen flow works

On a post, each click on the Amen button opens a copy of the post in a new tab and sends the old tab to the redirect link. After the set number of clicks, one Amen is counted and the reward popup plays the video. When the video ends (or after the fallback watch time if the player can't report), a Share on WhatsApp button appears; tapping it sends the message and opens another post. Progress is remembered per browser (localStorage), not enforced on the server.

## Run locally

```sh
npm install
npx wrangler d1 migrations apply jesus-moments --local   # once, and after new migrations
npm run build && npx wrangler dev                         # http://localhost:8787
npm test
```

The local admin password is in `.dev.vars` (`ADMIN_PASSWORD=...`, not committed).

## Deploy

```powershell
$env:XDG_CONFIG_HOME = "$env:USERPROFILE\.wrangler-randeepana"; npm run deploy
```

Builds, applies D1 migrations to the live database, and deploys the Worker (also at https://jesus-moments.fbencrypt.workers.dev).

## Social share image

- Front page (and posts without images): `public/og.jpg`, 1200x630, designed in `og/og-card.html` from `og/source.webp`.
- Each post: the 1200x675 JPEG made from its post image at upload.

To change the card, edit `og/og-card.html`, then re-render it with Edge and convert to JPEG:

```powershell
& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 --virtual-time-budget=4000 --screenshot="$PWD\og\og.png" ("file:///" + ("$PWD\og\og-card.html" -replace '\\','/' -replace ' ','%20'))
ffmpeg -y -i og/og.png -q:v 3 public/og.jpg
```

WhatsApp and Facebook cache previews; after changing an image, re-scrape the URL in the Facebook Sharing Debugger.

## Amen API

- `GET /api/react?slug=<slug>` → `{ amen, thanks }`
- `POST /api/react` with `{ "slug": "<slug>", "type": "amen" }` → `{ slug, type, count }` (404 if the post does not exist)
