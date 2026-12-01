-- Posts and site settings move from Markdown/code into D1 so /admin can edit them.
CREATE TABLE IF NOT EXISTS posts (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,        -- shown as the page heading, e.g. "John 3:16"
  quote TEXT NOT NULL,        -- the saying; used in the share message and as image alt text
  card_key TEXT,              -- R2 key of the 2:3 card image
  hero_key TEXT,              -- R2 key of the 16:9 hero image
  og_key TEXT,                -- R2 key of the 1200x675 JPEG share image
  video TEXT,                 -- YouTube (Shorts) link for the reward popup
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
