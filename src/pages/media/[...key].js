import { env } from 'cloudflare:workers';

// Post images from R2. Keys contain a random part, so a file never changes: cache it for a year.
export async function GET({ params }) {
  const key = params.key ?? '';
  if (!/^posts\/[a-z0-9-]+\/[a-z0-9-]+\.(avif|webp|jpg)$/.test(key)) return new Response('Not found', { status: 404 });
  const obj = await env.MEDIA.get(key);
  if (!obj) return new Response('Not found', { status: 404 });
  return new Response(obj.body, {
    headers: {
      'content-type': obj.httpMetadata?.contentType ?? 'application/octet-stream',
      'cache-control': 'public, max-age=31536000, immutable',
      etag: obj.httpEtag,
    },
  });
}
