import { env } from 'cloudflare:workers';
import { handleHit } from '../../lib/stats.js';

export const ALL = ({ request }) => handleHit(request, env.DB);
