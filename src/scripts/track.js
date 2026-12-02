// Counts a page view for the admin dashboard (and WhatsApp shares via trackShare).
// Prerendered pages (opened ahead of time for speed) only count once the visitor actually opens them.
const send = (type) => {
  const body = JSON.stringify({
    type,
    ref: document.referrer,
    utm: new URLSearchParams(location.search).get('utm_source') ?? '',
  });
  const blob = new Blob([body], { type: 'application/json' });
  if (!navigator.sendBeacon?.('/api/hit', blob)) {
    fetch('/api/hit', { method: 'POST', body, keepalive: true, headers: { 'content-type': 'application/json' } }).catch(() => {});
  }
};

if (document.prerendering) document.addEventListener('prerenderingchange', () => send('view'), { once: true });
else send('view');

export const trackShare = () => send('share');
