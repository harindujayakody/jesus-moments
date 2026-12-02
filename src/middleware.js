// Runs on every request: http -> https and www -> apex redirects, security headers,
// and a nonce-based Content-Security-Policy on public pages.
import { defineMiddleware } from 'astro:middleware';

const HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'strict-transport-security': 'max-age=63072000; includeSubDomains',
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
// Public pages: only scripts carrying this response's nonce run, plus whatever those load ('strict-dynamic'),
// so Google Analytics and pasted ads code keep working. 'https:' and 'unsafe-inline' are ignored by modern
// browsers when a nonce is present; they only keep very old browsers working.
const publicCsp = (nonce) => [
  `script-src 'nonce-${nonce}' 'strict-dynamic' https: 'unsafe-inline'`,
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'self'",
  'upgrade-insecure-requests',
].join('; ');

// The scheme the visitor really used: Cloudflare states it in cf-visitor ({"scheme":"http"}).
// request.url is not reliable for this (local dev rewrites it to http://<route host>).
const visitorUsedHttp = (request) => {
  try { return JSON.parse(request.headers.get('cf-visitor') ?? '{}').scheme === 'http'; } catch { return false; }
};

export const onRequest = defineMiddleware(async (context, next) => {
  const url = new URL(context.request.url);
  if (visitorUsedHttp(context.request)) {
    url.protocol = 'https:';
    return Response.redirect(url.toString(), 301);
  }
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
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }

  headers.set('x-frame-options', 'SAMEORIGIN');
  if (!(headers.get('content-type') ?? '').includes('text/html')) {
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }
  // stamp every <script> on the page (ours, GA's, the admin's ads code) with a fresh nonce
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
  const html = (await response.text()).replace(/<script\b/gi, `<script nonce="${nonce}"`);
  headers.set('content-security-policy', publicCsp(nonce));
  headers.delete('content-length');
  return new Response(html, { status: response.status, statusText: response.statusText, headers });
});
