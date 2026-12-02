import { env } from 'cloudflare:workers';

// All public pages, for search engines.
export async function GET({ site }) {
  const { results } = await env.DB.prepare('SELECT slug, created_at FROM posts ORDER BY created_at DESC').all();
  const url = (path) => new URL(path, site).href;
  const day = (d) => String(d).slice(0, 10);
  const items = [
    `<url><loc>${url('/')}</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`,
    ...results.map((p) => `<url><loc>${url(`/moments/${p.slug}/`)}</loc><lastmod>${day(p.created_at)}</lastmod></url>`),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
