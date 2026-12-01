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
- **Post page**: reference as the h1 → reactions → 16:9 hero (`heroImage`) → reactions, all in the centred 8-column area. The hero reveals with a clip-path inset + slow scale settle. With no photo, the quote shows in a white card in the hero's place.
- **Reactions** (single post only, two synced rows): Amen (solid blue) and Thank you God (blue outline) pills, inline, 52px high (two equal columns on phone). Idle buttons breathe a soft blue ring. Tap: pop scale, 12-spark burst (blue + warm gold), count slides in, check mark spins in. States: idle, said (ground + check), error (rolled back, message under them).
- **Tabs**: white pill track; active tab is ink-filled.

## Motion

- Page changes use cross-document view transitions: the header stays still, the page fades and rises, and the clicked tile morphs into the post's hero (shared `view-transition-name: m-<slug>`). Browsers without support load normally.
- Tiles rise in one after another (55ms stagger).
- Skeletons: images shimmer until loaded, then fade in; Amen counts show a blinking pill until the numbers arrive.

- Amen press: spring scale + spark burst + count bump.

Easing `cubic-bezier(0.16, 1, 0.3, 1)` throughout. All motion is disabled under `prefers-reduced-motion`.
