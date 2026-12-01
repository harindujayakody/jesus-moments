const SLUG = /^[a-z0-9-]{1,80}$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/amen') return env.ASSETS.fetch(request);

    if (request.method === 'GET') {
      const { results } = await env.DB.prepare('SELECT slug, count FROM amen').all();
      return Response.json(Object.fromEntries(results.map((r) => [r.slug, r.count])), {
        headers: { 'cache-control': 'no-store' },
      });
    }

    if (request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const slug = typeof body.slug === 'string' ? body.slug : '';
      if (!SLUG.test(slug)) return Response.json({ error: 'Invalid post' }, { status: 400 });
      // Only count posts that really exist, so nobody can fill the table with junk rows.
      const page = await env.ASSETS.fetch(new URL(`/moments/${slug}/`, url));
      if (!page.ok) return Response.json({ error: 'Post not found' }, { status: 404 });
      // shortcut: one-Amen-per-visitor is enforced in the browser only; add a per-IP rate limit if counts get abused.
      const row = await env.DB.prepare(
        'INSERT INTO amen (slug, count) VALUES (?, 1) ON CONFLICT(slug) DO UPDATE SET count = count + 1 RETURNING count'
      ).bind(slug).first();
      return Response.json({ slug, count: row.count });
    }

    return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, POST' } });
  },
};
