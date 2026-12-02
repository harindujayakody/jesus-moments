import { env } from 'cloudflare:workers';

// Short share link: /amen/<id> -> /moments/<slug>/ (post addresses never change, so the redirect is permanent)
export async function GET({ params, url }) {
  const id = String(params.id ?? '').toLowerCase();
  if (!/^[a-z0-9]{3,12}$/.test(id)) return new Response('Not found', { status: 404 });
  const post = await env.DB.prepare('SELECT slug FROM posts WHERE short_id = ?').bind(id).first();
  if (!post) return Response.redirect(new URL('/', url).href, 302); // unknown link: the home page
  return Response.redirect(new URL(`/moments/${post.slug}/`, url).href, 301);
}
