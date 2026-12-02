import { env } from 'cloudflare:workers';
import { handleHit } from '../../lib/stats.js';
import { allowed, tooMany } from '../../lib/limit.js';

export const ALL = async ({ request }) => {
  if (Number(request.headers.get('content-length') ?? 0) > 2048) return new Response(null, { status: 413 });
  if (!(await allowed(env.API_LIMIT, request, 'hit'))) return tooMany();
  return handleHit(request, env.DB);
};
