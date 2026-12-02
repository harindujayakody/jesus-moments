// Amen buttons on the single post page (one above the image, one below, kept in sync; tapping the image counts too).
// Settings come from /admin via the #amen-config JSON on the page.
// Each click before the last: a copy of this page opens in a new tab and this tab goes to redirectUrl.
// The last click: counts one Amen, opens WhatsApp with the share message, and this tab opens another post.
// The green button beside the bottom Amen opens the WhatsApp link from admin, or shares the post.
// Buttons never change colour; a click after the last one simply starts the cycle over.
import { trackShare } from './track.js';

const configEl = document.getElementById('amen-config');
const boxes = [...document.querySelectorAll('[data-reactions]')];

if (configEl && boxes.length) {
  const cfg = JSON.parse(configEl.textContent);
  const CLICKS = Math.max(1, cfg.clicks || 2);
  const slug = boxes[0].dataset.reactions;
  const buttons = boxes.map((b) => b.querySelector('[data-type="amen"]'));
  // everything that counts as an Amen click: the buttons plus the hero image
  const triggers = [...buttons, ...document.querySelectorAll('[data-amen-trigger]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
    del: (k) => { try { localStorage.removeItem(k); } catch {} },
  };
  const LEFT = `amen-left:${slug}`;
  const TIME = `amen-time:${slug}`; // when this post was last clicked
  // progress on a post is forgotten this long after the last click; 0 = never
  const EXPIRE = Math.max(0, cfg.resetSeconds ?? 5) * 1000;
  const expired = (s) => EXPIRE > 0 && !(Date.now() - Number(store.get(`amen-time:${s}`) || 0) < EXPIRE);

  if (store.get(LEFT) !== null && expired(slug)) [LEFT, TIME].forEach(store.del);
  const saved = Number(store.get(LEFT));
  // a saved countdown larger than the current setting (admin lowered it) is capped
  let left = store.get(LEFT) !== null && saved >= 0 ? Math.min(saved, CLICKS) : CLICKS;

  // if the visitor stays on the page past the reset time, the countdown starts over
  let resetTimer;
  const scheduleReset = () => {
    clearTimeout(resetTimer);
    if (!EXPIRE || store.get(TIME) === null) return;
    const wait = Number(store.get(TIME)) + EXPIRE - Date.now();
    resetTimer = setTimeout(() => { [LEFT, TIME].forEach(store.del); left = CLICKS; }, Math.max(0, wait));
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
  const bump = (btn) => { btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump'); burst(btn); };

  // WhatsApp share link with this post's message
  const shareUrl = () => {
    // the short link (/amen/<id>) redirects to this post; posts without one use the full address
    const url = cfg.shortId ? `${location.origin}/amen/${cfg.shortId}` : `${location.origin}/moments/${slug}/`;
    const text = cfg.shareMessage
      .replaceAll('{quote}', cfg.quote)
      .replaceAll('{reference}', cfg.reference)
      .replaceAll('{url}', url);
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  };
  // another post, preferring ones this visitor hasn't finished (or whose reset time has passed)
  const nextPost = () => {
    const fresh = cfg.next.filter((s) => store.get(`amen-left:${s}`) !== '0' || expired(s));
    const pool = fresh.length ? fresh : cfg.next;
    return pool.length ? `/moments/${pool[Math.floor(Math.random() * pool.length)]}/` : null;
  };

  scheduleReset();

  triggers.forEach((btn) => btn.addEventListener('click', () => {
    if (left === 0) left = CLICKS; // finished before: start over
    left -= 1;
    store.set(LEFT, String(left));
    store.set(TIME, String(Date.now()));
    scheduleReset();
    buttons.forEach(bump);

    if (left === 0) {
      // last click: count the Amen (keepalive survives the page change), share, move on
      fetch('/api/react', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ slug, type: 'amen' }),
        keepalive: true,
      }).catch(() => {});
      trackShare();
      window.open(shareUrl(), '_blank');
      const next = nextPost();
      if (next) location.href = next;
      return;
    }

    // tab-under: must run synchronously inside the click, or the browser blocks the new tab.
    // If the new tab is blocked (common in in-app browsers), the visitor simply stays here.
    if (window.open(location.href, '_blank')) location.href = cfg.redirectUrl;
  }));

  // green button: the WhatsApp channel/group from admin, or share this post
  document.querySelectorAll('[data-whatsapp]').forEach((btn) => btn.addEventListener('click', () => {
    bump(btn);
    trackShare();
    window.open(cfg.whatsappLink || shareUrl(), '_blank');
  }));
}
