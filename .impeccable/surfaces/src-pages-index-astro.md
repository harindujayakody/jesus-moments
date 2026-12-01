---
version: 1
slug: "src-pages-index-astro"
primary_target: "src/pages/index.astro"
related_targets: ["src/pages/moments/[slug].astro"]
---

Scope: home listing (2-column card grid) and single post page with Amen button. Visitor mode: Read.
Audience: general public on phones in a short devotional moment. Action: read, open a post, say Amen once.

## Direction contract

THESIS: A warm, friendly app surface where the words lead and the only bright colour on screen is something you can press. Refuses the devotional-blog default of a sunrise photo hero with gold accents.
OWN-WORLD: Warm tinted ground (#f6efe6), white soft-cornered cards (24px radius), near-black warm ink, one saturated blue (#2f6df6) reserved strictly for actionable Amen/controls. Jost for headings and labels, Poppins for reading text. Plain-language labels.
STORY: The reader sees today's sayings, opens one, reads it calmly, taps Amen and sees the count rise with them.
FIRST VIEWPORT: Top bar with "Jesus Moments" left and Sayings/Prayers filter right; page title "Today's moments" with one-line subtitle; strict 12-col grid, cards span 6 (2 columns) on desktop, 12 on phone; each card: kind + reference line, quote at ~24px, Amen pill with count.
FORM: challenger digital-design-canon-warm-consumer-app-surface (chosen over assigned candidate 6); seed:cff9b740fdbc282d
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
