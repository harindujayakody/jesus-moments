-- Short share links: https://miracle7.online/amen/<short_id> redirects to the post.
-- 3 characters from the same 32-letter alphabet as newShortId() in src/lib/posts.js (no 0/o, 1/l).
ALTER TABLE posts ADD COLUMN short_id TEXT;
UPDATE posts SET short_id =
  substr('abcdefghijkmnpqrstuvwxyz23456789', abs(random()) % 32 + 1, 1) ||
  substr('abcdefghijkmnpqrstuvwxyz23456789', abs(random()) % 32 + 1, 1) ||
  substr('abcdefghijkmnpqrstuvwxyz23456789', abs(random()) % 32 + 1, 1);
-- re-roll any duplicates (rare with a few dozen posts) so the unique index can be built
UPDATE posts SET short_id =
  substr('abcdefghijkmnpqrstuvwxyz23456789', abs(random()) % 32 + 1, 1) ||
  substr('abcdefghijkmnpqrstuvwxyz23456789', abs(random()) % 32 + 1, 1) ||
  substr('abcdefghijkmnpqrstuvwxyz23456789', abs(random()) % 32 + 1, 1)
WHERE rowid IN (SELECT p.rowid FROM posts p JOIN posts q ON q.short_id = p.short_id AND q.rowid < p.rowid);
UPDATE posts SET short_id =
  substr('abcdefghijkmnpqrstuvwxyz23456789', abs(random()) % 32 + 1, 1) ||
  substr('abcdefghijkmnpqrstuvwxyz23456789', abs(random()) % 32 + 1, 1) ||
  substr('abcdefghijkmnpqrstuvwxyz23456789', abs(random()) % 32 + 1, 1)
WHERE rowid IN (SELECT p.rowid FROM posts p JOIN posts q ON q.short_id = p.short_id AND q.rowid < p.rowid);
CREATE UNIQUE INDEX IF NOT EXISTS posts_short_id ON posts (short_id);
