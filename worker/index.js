const SLUG = /^[a-z0-9-]{1,80}$/;
// whitelist: the type is used as a column name, so only these two may reach SQL
const COLUMNS = { amen: 'count', thanks: 'thanks' };

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/react') return env.ASSETS.fetch(request);

    if (request.method === 'GET') {
      const slug = url.searchParams.get('slug') || '';
      if (!SLUG.test(slug)) return Response.json({ error: 'Invalid post' }, { status: 400 });
      const row = await env.DB.prepare('SELECT count, thanks FROM amen WHERE slug = ?').bind(slug).first();
      return Response.json({ amen: row?.count ?? 0, thanks: row?.thanks ?? 0 }, {
        headers: { 'cache-control': 'no-store' },
      });
    }

    if (request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const slug = typeof body.slug === 'string' ? body.slug : '';
      const col = COLUMNS[body.type];
      if (!SLUG.test(slug) || !col) return Response.json({ error: 'Invalid request' }, { status: 400 });
      // Only count posts that really exist, so nobody can fill the table with junk rows.
      const page = await env.ASSETS.fetch(new URL(`/moments/${slug}/`, url));
      if (!page.ok) return Response.json({ error: 'Post not found' }, { status: 404 });
      // shortcut: one-per-visitor is enforced in the browser only; add a per-IP rate limit if counts get abused.
      const row = await env.DB.prepare(
        `INSERT INTO amen (slug, ${col}) VALUES (?, 1) ON CONFLICT(slug) DO UPDATE SET ${col} = ${col} + 1 RETURNING ${col} AS n`
      ).bind(slug).first();
      return Response.json({ slug, type: body.type, count: row.n });
    }

    return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, POST' } });
  },
};
