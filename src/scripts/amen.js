const buttons = [...document.querySelectorAll('[data-amen]')];
const fmt = new Intl.NumberFormat();
const KEY = (slug) => `amen:${slug}`;

function said(slug) {
  try { return localStorage.getItem(KEY(slug)) === '1'; } catch { return false; }
}
function remember(slug, on) {
  try { on ? localStorage.setItem(KEY(slug), '1') : localStorage.removeItem(KEY(slug)); } catch {}
}
function paint(btn, count, done) {
  btn.querySelector('.count').textContent = count > 0 ? fmt.format(count) : '';
  btn.setAttribute('aria-pressed', String(done));
  btn.dataset.n = count;
}

if (buttons.length) {
  buttons.forEach((b) => paint(b, 0, said(b.dataset.amen)));

  fetch('/api/amen')
    .then((r) => (r.ok ? r.json() : {}))
    .then((counts) => buttons.forEach((b) => paint(b, counts[b.dataset.amen] || 0, said(b.dataset.amen))))
    .catch(() => {});

  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-amen]');
    if (!btn || btn.getAttribute('aria-pressed') === 'true') return;
    const slug = btn.dataset.amen;
    const same = buttons.filter((b) => b.dataset.amen === slug);
    const error = document.querySelector('[data-amen-error]');
    const before = Number(btn.dataset.n) || 0;

    // optimistic: show it immediately, roll back if the server refuses
    same.forEach((b) => { paint(b, before + 1, true); b.classList.add('bump'); });
    remember(slug, true);
    if (error) error.textContent = '';
    try {
      const res = await fetch('/api/amen', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ slug }),
      });
      if (!res.ok) throw new Error();
      const { count } = await res.json();
      same.forEach((b) => paint(b, count, true));
    } catch {
      remember(slug, false);
      same.forEach((b) => paint(b, before, false));
      if (error) error.textContent = 'Your Amen didn’t go through. Check your connection and try again.';
    }
  });
}
