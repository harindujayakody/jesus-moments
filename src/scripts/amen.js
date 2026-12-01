// Amen / Thank you God buttons on the single post page (one row above the image, one below).
// On the first tap, a copy of this page opens in a new tab and this tab goes to REDIRECT_URL.
const REDIRECT_URL = 'https://google.com';
const boxes = [...document.querySelectorAll('[data-reactions]')];

if (boxes.length) {
  const slug = boxes[0].dataset.reactions;
  const buttons = boxes.flatMap((b) => [...b.querySelectorAll('[data-type]')]);
  const errors = boxes.map((b) => b.querySelector('.react-error'));
  const ofType = (type) => buttons.filter((b) => b.dataset.type === type);
  const fmt = new Intl.NumberFormat();
  const key = (type) => `${type}:${slug}`;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const said = (type) => { try { return localStorage.getItem(key(type)) === '1'; } catch { return false; } };
  const remember = (type, on) => { try { on ? localStorage.setItem(key(type), '1') : localStorage.removeItem(key(type)); } catch {} };
  const paint = (type, count, done) => ofType(type).forEach((btn) => {
    btn.querySelector('.count').textContent = count > 0 ? fmt.format(count) : '';
    btn.setAttribute('aria-pressed', String(done));
    btn.dataset.n = count;
  });
  const burst = (btn) => {
    if (reduced) return;
    for (let i = 0; i < 12; i++) {
      const s = document.createElement('span');
      s.className = 'spark';
      s.style.setProperty('--a', `${i * 30 + Math.random() * 12}deg`);
      s.style.setProperty('--d', `${40 + Math.random() * 26}px`);
      btn.append(s);
      s.addEventListener('animationend', () => s.remove());
    }
  };

  ['amen', 'thanks'].forEach((t) => paint(t, 0, said(t)));
  fetch(`/api/react?slug=${encodeURIComponent(slug)}`)
    .then((r) => (r.ok ? r.json() : {}))
    .then((counts) => ['amen', 'thanks'].forEach((t) => paint(t, counts[t] || 0, said(t))))
    .catch(() => {})
    .finally(() => boxes.forEach((b) => b.classList.remove('loading'))); // end the count skeleton

  buttons.forEach((btn) => btn.addEventListener('click', async () => {
    if (btn.getAttribute('aria-pressed') === 'true') return;
    const type = btn.dataset.type;
    const before = Number(btn.dataset.n) || 0;

    // optimistic: celebrate immediately, roll back if the server refuses
    paint(type, before + 1, true);
    ofType(type).forEach((b) => { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); });
    burst(btn);
    remember(type, true);
    errors.forEach((e) => (e.textContent = ''));

    // tab-under: must run synchronously inside the click, or the browser blocks the new tab.
    // If the new tab is blocked (common in in-app browsers), stay here so the visitor keeps the site.
    const copy = window.open(location.href, '_blank');
    const leaving = Boolean(copy);

    try {
      // keepalive lets the count save even though this tab is navigating away
      const req = fetch('/api/react', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ slug, type }),
        keepalive: true,
      });
      if (leaving) { location.href = REDIRECT_URL; return; }
      const res = await req;
      if (!res.ok) throw new Error();
      paint(type, (await res.json()).count, true);
    } catch {
      remember(type, false);
      paint(type, before, false);
      // show the message only under the row that was tapped
      btn.closest('[data-reactions]').querySelector('.react-error').textContent =
        'That didn’t go through. Check your connection and try again.';
    }
  }));
}
