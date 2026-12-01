// Countdown Amen button on the single post page (one above the image, one below, kept in sync).
// Each click: the countdown drops (3 → 2 → 1), a copy of this page opens in a new tab and this
// tab goes to REDIRECT_URL. The last click counts one Amen and the new tab opens the reward video.
const REDIRECT_URL = 'https://google.com';
// YouTube link or a file in /public (e.g. '/reward.mp4'); empty shows a placeholder
const REWARD_VIDEO = '';
const CLICKS = 3;
// YouTube and the placeholder can't report "ended", so the share step unlocks after this many seconds
const WATCH_SECONDS = 10;
// WhatsApp message; {quote}, {reference} and {url} are filled in per post
// WhatsApp: *text* is bold, _text_ is italic (italic doesn't cross line breaks, so each line gets its own)
const SHARE_MESSAGE = '🙏 _"{quote}"_\n_— {reference}_\n\nWatch this and say Amen🙏:\n{url}\n\n*Share this Message to 5 People to get Good News Tomorrow!* ✝️💗';

const boxes = [...document.querySelectorAll('[data-reactions]')];

if (boxes.length) {
  const slug = boxes[0].dataset.reactions;
  const buttons = boxes.map((b) => b.querySelector('[data-type="amen"]'));
  const fmt = new Intl.NumberFormat();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
    del: (k) => { try { localStorage.removeItem(k); } catch {} },
  };
  const LEFT = `amen-left:${slug}`;
  const REWARD = `amen-reward:${slug}`;

  const saved = Number(store.get(LEFT));
  let left = store.get(LEFT) !== null && saved >= 0 && saved <= CLICKS ? saved : CLICKS;
  let count = 0;

  const paint = () => buttons.forEach((btn) => {
    btn.querySelector('.label').textContent = left > 0 ? `Click ${left} Amen🙏` : 'Amen🙏';
    btn.querySelector('.count').textContent = left === 0 && count > 0 ? fmt.format(count) : '';
    btn.setAttribute('aria-pressed', String(left === 0));
    btn.setAttribute('aria-label', left > 0 ? `Say Amen: ${left} ${left === 1 ? 'click' : 'clicks'} left` : `Amen said, ${count} in total`);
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

  // ---------- reward popup ----------
  const dialog = document.getElementById('reward');
  const holder = dialog?.querySelector('[data-video]');
  const hint = dialog?.querySelector('[data-hint]');
  const share = dialog?.querySelector('[data-share]');
  let watchTimer;
  const unlockShare = () => {
    clearTimeout(watchTimer);
    hint.hidden = true;
    share.hidden = false;
    share.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); // short screens: bring the button into view
  };
  const showReward = () => {
    store.del(REWARD);
    if (!dialog) return;
    hint.hidden = false;
    share.hidden = true;
    const yt = REWARD_VIDEO.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
    if (yt) {
      holder.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0" title="Reward video" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    } else if (REWARD_VIDEO) {
      const v = Object.assign(document.createElement('video'), { src: REWARD_VIDEO, controls: true, autoplay: true, playsInline: true });
      v.addEventListener('ended', unlockShare);
      holder.replaceChildren(v);
    } else {
      holder.innerHTML = '<p class="reward-placeholder">Your reward video will play here.</p>';
    }
    if (!holder.querySelector('video')) watchTimer = setTimeout(unlockShare, WATCH_SECONDS * 1000);
    dialog.showModal();
  };
  dialog?.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); }); // backdrop click
  dialog?.addEventListener('close', () => { clearTimeout(watchTimer); holder.replaceChildren(); }); // stop the video

  // share to WhatsApp, then open a new post (one this visitor hasn't finished yet, if any)
  dialog?.querySelector('[data-share-wa]').addEventListener('click', () => {
    const url = `${location.origin}/moments/${slug}/`;
    const text = SHARE_MESSAGE
      .replace('{quote}', dialog.dataset.quote)
      .replace('{reference}', dialog.dataset.reference)
      .replace('{url}', url);
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    const others = JSON.parse(dialog.dataset.next || '[]');
    const fresh = others.filter((s) => store.get(`amen-left:${s}`) !== '0');
    const pool = fresh.length ? fresh : others;
    if (pool.length) location.href = `/moments/${pool[Math.floor(Math.random() * pool.length)]}/`;
  });

  paint();
  if (left === 0 && store.get(REWARD)) showReward();
  fetch(`/api/react?slug=${encodeURIComponent(slug)}`)
    .then((r) => (r.ok ? r.json() : {}))
    .then((c) => { count = c.amen || 0; paint(); })
    .catch(() => {})
    .finally(() => boxes.forEach((b) => b.classList.remove('loading')));

  buttons.forEach((btn) => btn.addEventListener('click', () => {
    if (left === 0) return;
    left -= 1;
    store.set(LEFT, String(left));
    let save;
    if (left === 0) {
      count += 1;
      store.set(REWARD, '1'); // the tab that stays on our site shows the video
      // keepalive lets the count save even though this tab is navigating away
      save = fetch('/api/react', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ slug, type: 'amen' }),
        keepalive: true,
      });
    }
    paint();
    buttons.forEach((b) => { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); });
    burst(btn);

    // tab-under: must run synchronously inside the click, or the browser blocks the new tab.
    // If the new tab is blocked (common in in-app browsers), stay here so the visitor keeps the site.
    if (window.open(location.href, '_blank')) { location.href = REDIRECT_URL; return; }

    if (save) {
      save.then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((r) => { count = r.count; paint(); })
        .catch(() => {
          left = 1; count -= 1; store.set(LEFT, '1'); store.del(REWARD); paint();
          btn.closest('[data-reactions]').querySelector('.react-error').textContent =
            'Your Amen didn’t go through. Check your connection and try again.';
        });
      if (left === 0) showReward();
    }
  }));
}
