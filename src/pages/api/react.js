import { env } from 'cloudflare:workers';
import { handleReact } from '../../lib/react.js';
import { allowed, tooMany } from '../../lib/limit.js';

export const ALL = async ({ request }) => {
  if (request.method === 'POST' && !(await allowed(env.API_LIMIT, request, 'react'))) return tooMany();
  return handleReact(request, env.DB);
};
