// Runs on every request: www -> apex redirect and security headers.
import { defineMiddleware } from 'astro:middleware';

const HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'strict-transport-security': 'max-age=31536000; includeSubDomains',
  'cross-origin-opener-policy': 'same-origin-allow-popups', // keeps window.open (WhatsApp, tab-under) working
};
// the admin loads nothing from other sites except flag and favicon images on the dashboard
const ADMIN_CSP = [
  "default-src 'self'",
  "img-src 'self' data: blob: https://flagcdn.com https://www.google.com https://*.gstatic.com",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'none'",
].join('; ');

export const onRequest = defineMiddleware(async (context, next) => {
  const url = new URL(context.request.url);
  if (url.hostname.startsWith('www.')) {
    url.hostname = url.hostname.slice(4);
    return Response.redirect(url.toString(), 301); // one canonical address
  }
  const response = await next();
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(HEADERS)) if (!headers.has(k)) headers.set(k, v);
  if (url.pathname.startsWith('/admin')) {
    headers.set('content-security-policy', ADMIN_CSP);
    headers.set('x-frame-options', 'DENY');
    headers.set('x-robots-tag', 'noindex, nofollow');
  } else {
    headers.set('x-frame-options', 'SAMEORIGIN');
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
});
