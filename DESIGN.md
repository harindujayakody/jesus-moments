---
name: Jesus Moments
world: warm-consumer-app-surface
---

# Design system

Warm app surface: soft white cards on a warm tinted ground; the words lead, and the only bright colour on screen is something you can press.

## Colour (src/styles/global.css :root)

| Token | Value | Use |
|---|---|---|
| `--ground` | #f6efe6 | page background, "said" Amen state |
| `--card` | #ffffff | cards, tab bar |
| `--ink` | #1d1b19 | text, active tab |
| `--ink-soft` | #625950 | secondary text (meta, intro, links) |
| `--line` | #e6dbcd | dividers |
| `--action` | #2f6df6 | **only** actionable controls (Amen, focus ring) |
| `--error` | #b42318 | error messages |

Rule: blue means "you can press this". Once an Amen is said it is no longer an action, so it turns ground-coloured with a check.

## Type

- **Jost** 500/600: brand, headings, tabs, meta labels, links.
- **Poppins** 400/500/600: reading text, quotes, buttons.
- Self-hosted via @fontsource. Headings `clamp()` 40–64px, tracking -0.02em. Card quotes 22px (20px phone), single-post quote up to 30px at max 34ch.

## Grid

- `.wrap`: max 1200px content, side margin `clamp(16px, 5vw, 48px)`.
- `.grid`: 12 columns, 24px gutter (16px under 760px).
- `.span-8.start-3` = centred single-post column (spans 12 under 760px). Tile grids use `.tiles` (4 / 2 columns).
- Spacing: 8px scale `--s1`…`--s7` (8, 16, 24, 32, 48, 64, 96).

## Components

- **Tile (listing card)**: image only, 2:3, 24px radius (16 phone), uses the post's `cardImage`, whole tile links to the post; lifts and zooms slightly on hover. Without a photo it shows the reference and quote as text. Listing grid (`.tiles`): 4 columns above 900px, 2 columns below, full content width; order is shuffled on every page load. "More moments" on a post shows 4 random small tiles (4 across on desktop, 2 x 2 on phone).
- **Post page**: reference as the centred h1 → Amen → 16:9 hero (`heroImage`) → Amen, all in the centred 8-column area. Rule: both Amen buttons must be visible without scrolling; on desktop the hero shrinks with the screen height to keep that true. The hero reveals with a clip-path inset + slow scale settle. With no photo, a 16:9 placeholder with a cross keeps the space (the quote stays available to screen readers).
- **Amen button** (single post only, one above and one below the hero, synced): large solid blue pill (64px high, min 300px wide on desktop; full width, 60px on phones), centred, reading "Click 3 Amen🙏", counting down to 1; each click does the tab-under. The last click counts one Amen and opens the reward popup. Idle button breathes a soft blue ring. Tap: pop scale, 12-spark burst, count slides in. Done state: ground + check + total.
- **Reward popup**: centred `<dialog>`, 720px max, 24px radius, blurred dark backdrop, 16:9 video area (YouTube, MP4 or placeholder), ink Close pill. Rises in on open. After the video, a share panel (ground tint) rises in with a WhatsApp-green pill that breathes; tapping it opens WhatsApp and moves to a new post.
- **Header**: brand only, no menu. Posts link back to the home page ("All moments").

## Motion

- Page changes use cross-document view transitions: the header stays still, the page crossfades, and the clicked tile morphs into the post's hero (shared `view-transition-name: m-<slug>`, snapshots cropped, not stretched). On-load entrances are skipped when arriving through a transition. Browsers without support load normally.
- Speed: speculation rules prefetch every link and prerender on hover / touch start, and the three first-screen fonts are preloaded.
- Tiles rise in one after another (55ms stagger).
- Skeletons: images shimmer until loaded, then fade in; Amen counts show a blinking pill until the numbers arrive.

- Amen press: spring scale + spark burst + count bump.

Easing `cubic-bezier(0.16, 1, 0.3, 1)` throughout. All motion is disabled under `prefers-reduced-motion`.
