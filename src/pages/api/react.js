import { env } from 'cloudflare:workers';
import { handleReact } from '../../lib/react.js';

export const ALL = ({ request }) => handleReact(request, env.DB);
