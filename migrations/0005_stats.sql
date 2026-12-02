-- Daily traffic totals for the admin dashboard.
-- kind: 'view' (key ''), 'country' (key = ISO code), 'source' (key = site or utm label), 'share' (key '')
CREATE TABLE IF NOT EXISTS stats (
  day TEXT NOT NULL,          -- YYYY-MM-DD (UTC)
  kind TEXT NOT NULL,
  key TEXT NOT NULL DEFAULT '',
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, kind, key)
);
