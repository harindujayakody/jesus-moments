// Amen / Thank you God buttons on the single post page.
const box = document.querySelector('[data-reactions]');

if (box) {
  const slug = box.dataset.reactions;
  const buttons = [...box.querySelectorAll('[data-type]')];
  const error = box.querySelector('.react-error');
  const fmt = new Intl.NumberFormat();
  const key = (type) => `${type}:${slug}`;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const said = (type) => { try { return localStorage.getItem(key(type)) === '1'; } catch { return false; } };
  const remember = (type, on) => { try { on ? localStorage.setItem(key(type), '1') : localStorage.removeItem(key(type)); } catch {} };
  const paint = (btn, count, done) => {
    btn.querySelector('.count').textContent = count > 0 ? fmt.format(count) : '';
    btn.setAttribute('aria-pressed', String(done));
    btn.dataset.n = count;
  };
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

  buttons.forEach((b) => paint(b, 0, said(b.dataset.type)));
  fetch(`/api/react?slug=${encodeURIComponent(slug)}`)
    .then((r) => (r.ok ? r.json() : {}))
    .then((counts) => buttons.forEach((b) => paint(b, counts[b.dataset.type] || 0, said(b.dataset.type))))
    .catch(() => {});

  buttons.forEach((btn) => btn.addEventListener('click', async () => {
    if (btn.getAttribute('aria-pressed') === 'true') return;
    const type = btn.dataset.type;
    const before = Number(btn.dataset.n) || 0;

    // optimistic: celebrate immediately, roll back if the server refuses
    paint(btn, before + 1, true);
    btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump');
    burst(btn);
    remember(type, true);
    error.textContent = '';
    try {
      const res = await fetch('/api/react', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ slug, type }),
      });
      if (!res.ok) throw new Error();
      paint(btn, (await res.json()).count, true);
    } catch {
      remember(type, false);
      paint(btn, before, false);
      error.textContent = 'That didn’t go through. Check your connection and try again.';
    }
  }));
}
