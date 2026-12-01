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
- `.span-6` = listing card (2 columns). `.span-8.start-3` = centred single-post column. Everything spans 12 under 760px.
- Spacing: 8px scale `--s1`…`--s7` (8, 16, 24, 32, 48, 64, 96).

## Components

- **Card (listing tile)**: 24px radius, 16px padding, 2:3 image (16px radius) on the left 2fr, words on the right 3fr: meta → quote link (6-line clamp) → Open. Image and quote both open the post. No reactions on listings. Two columns from 900px up; below that one column with a 112–200px image.
- **Post hero**: 16:9 image, 24px radius, above the quote card; reveals with a clip-path inset + slow scale settle on load.
- **Reactions** (single post only): Amen (solid blue) and Thank you God (blue outline) pills, inline, 52px high. Tap: pop scale, 12-spark burst (blue + warm gold), count slides in, check mark spins in. States: idle, said (ground + check), error (rolled back, message under them).
- **Tabs**: white pill track; active tab is ink-filled.

## Motion

One moment: the Amen press (spring scale + count bump), `cubic-bezier(0.16, 1, 0.3, 1)`. Disabled under `prefers-reduced-motion`.
