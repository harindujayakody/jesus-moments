// Post queries and helpers shared by pages and admin.
export const media = (key) => (key ? `/media/${key}` : null);

export function slugify(title) {
  return String(title).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'post';
}

// short share-link id: 3 characters (32,768 possible), no look-alikes (0/o, 1/l); 32 letters so every byte maps evenly
const SHORT = 'abcdefghijkmnpqrstuvwxyz23456789';
export const newShortId = () => [...crypto.getRandomValues(new Uint8Array(3))].map((b) => SHORT[b % 32]).join('');

export async function uniqueSlug(db, title) {
  const base = slugify(title);
  for (let i = 1; i < 100; i++) {
    const slug = i === 1 ? base : `${base}-${i}`;
    if (!(await db.prepare('SELECT 1 FROM posts WHERE slug = ?').bind(slug).first())) return slug;
  }
  return `${base}-${crypto.randomUUID().slice(0, 8)}`;
}

export const allPosts = (db) =>
  db.prepare('SELECT slug, title, quote, card_key FROM posts ORDER BY created_at DESC').all().then((r) => r.results);

export const getPost = (db, slug) => db.prepare('SELECT * FROM posts WHERE slug = ?').bind(slug).first();

// a handful of other posts for "More moments" and the next post after sharing
export const otherPosts = (db, slug, n = 12) =>
  db.prepare('SELECT slug, title, quote, card_key FROM posts WHERE slug != ? ORDER BY RANDOM() LIMIT ?').bind(slug, n).all().then((r) => r.results);
