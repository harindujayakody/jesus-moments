// Per-visitor rate limiting with Cloudflare's rate limiting binding (configured in wrangler.jsonc).
// Returns true when the request may go ahead. Without the binding (e.g. some local setups) nothing is limited.
export async function allowed(limiter, request, scope) {
  if (!limiter) return true;
  const ip = request.headers.get('cf-connecting-ip') ?? 'unknown';
  const { success } = await limiter.limit({ key: `${scope}:${ip}` });
  return success;
}

export const tooMany = () => new Response('Too many requests', { status: 429, headers: { 'retry-after': '60' } });
