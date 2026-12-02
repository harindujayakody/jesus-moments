// Lightweight traffic stats: daily totals in D1 (table `stats`), written by POST /api/hit.

export const day = (d = new Date()) => d.toISOString().slice(0, 10); // UTC day
const daysAgo = (n, now = new Date()) => day(new Date(now.getTime() - n * 86_400_000));

// well-known sites, so e.g. l.facebook.com and m.facebook.com count as one source
const KNOWN = [
  [/(^|\.)google\./, 'google.com'],
  [/(^|\.)(facebook|fb)\.com$|(^|\.)fb\.me$/, 'facebook.com'],
  [/(^|\.)instagram\.com$/, 'instagram.com'],
  [/(^|\.)(whatsapp\.com|wa\.me)$|^l\.wl\.co$/, 'whatsapp.com'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'youtube.com'],
  [/(^|\.)(twitter\.com|x\.com|t\.co)$/, 'x.com'],
  [/(^|\.)tiktok\.com$/, 'tiktok.com'],
  [/(^|\.)bing\.com$/, 'bing.com'],
  [/(^|\.)pinterest\./, 'pinterest.com'],
  [/(^|\.)(telegram\.org|t\.me)$/, 'telegram.org'],
  [/(^|\.)reddit\.com$/, 'reddit.com'],
  [/(^|\.)duckduckgo\.com$/, 'duckduckgo.com'],
  [/(^|\.)yahoo\.com$/, 'yahoo.com'],
];

// Where a visit came from: a utm_source label, a referring site, 'direct', or null for our own pages.
export function sourceOf(referrer, ownHost, utm = '') {
  const label = String(utm).toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 40);
  if (label) return label;
  let host;
  try { host = new URL(referrer).hostname.toLowerCase(); } catch { return 'direct'; }
  if (!host) return 'direct';
  host = host.replace(/^www\./, '');
  if (host === ownHost.replace(/^www\./, '')) return null; // moving between our own pages
  for (const [re, name] of KNOWN) if (re.test(host)) return name;
  return host.slice(0, 60);
}

// POST /api/hit {type: 'view' | 'share', ref, utm}
export async function handleHit(request, db) {
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { allow: 'POST' } });
  const body = await request.json().catch(() => ({}));
  const type = body.type === 'share' ? 'share' : body.type === 'view' ? 'view' : null;
  if (!type) return new Response(null, { status: 400 });
  // shortcut: hits are not deduplicated or bot-filtered; add Cloudflare bot scores if counts look inflated
  const today = day();
  const up = db.prepare('INSERT INTO stats (day, kind, key, n) VALUES (?, ?, ?, 1) ON CONFLICT(day, kind, key) DO UPDATE SET n = n + 1');
  const writes = [up.bind(today, type, '')];
  if (type === 'view') {
    const country = /^[A-Z]{2}$/.test(request.cf?.country ?? '') ? request.cf.country : 'XX';
    writes.push(up.bind(today, 'country', country));
    const source = sourceOf(String(body.ref ?? '').slice(0, 500), new URL(request.url).hostname, body.utm);
    if (source) writes.push(up.bind(today, 'source', source));
  }
  await db.batch(writes);
  return new Response(null, { status: 204 });
}

// Everything the admin dashboard shows.
export async function loadStats(db, now = new Date()) {
  const today = day(now), yesterday = daysAgo(1, now), weekStart = daysAgo(6, now);
  const sum = (kind, from, to = today) =>
    db.prepare('SELECT COALESCE(SUM(n), 0) AS n FROM stats WHERE kind = ? AND day BETWEEN ? AND ?').bind(kind, from, to).first('n');
  const top = (kind, limit) =>
    db.prepare('SELECT key, SUM(n) AS n FROM stats WHERE kind = ? AND day BETWEEN ? AND ? GROUP BY key ORDER BY n DESC LIMIT ?')
      .bind(kind, weekStart, today, limit).all().then((r) => r.results);
  const [viewsToday, viewsYesterday, views7, shares7, sharesToday, sharesAll, perDay, countries, sources] = await Promise.all([
    sum('view', today), sum('view', yesterday, yesterday), sum('view', weekStart),
    sum('share', weekStart), sum('share', today), sum('share', '0000-00-00'),
    db.prepare("SELECT day, n FROM stats WHERE kind = 'view' AND key = '' AND day BETWEEN ? AND ?").bind(weekStart, today).all().then((r) => r.results),
    top('country', 20), top('source', 12),
  ]);
  const byDay = Object.fromEntries(perDay.map((r) => [r.day, r.n]));
  const week = Array.from({ length: 7 }, (_, i) => { const d = daysAgo(6 - i, now); return { day: d, n: byDay[d] ?? 0 }; });
  return { viewsToday, viewsYesterday, views7, shares7, sharesToday, sharesAll, week, countries, sources };
}
