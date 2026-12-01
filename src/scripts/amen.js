// Amen button on the single post page (one above the image, one below, kept in sync).
// Settings come from /admin via the #amen-config JSON on the page.
// Each click counts down silently (clicks → 0), a copy of this page opens in a new tab and this
// tab goes to redirectUrl. The last click counts one Amen and the new tab opens the reward video;
// after the video, a WhatsApp share button sends the message and opens another post.
const configEl = document.getElementById('amen-config');
const boxes = [...document.querySelectorAll('[data-reactions]')];

if (configEl && boxes.length) {
  const cfg = JSON.parse(configEl.textContent);
  const CLICKS = Math.max(1, cfg.clicks || 3);
  const slug = boxes[0].dataset.reactions;
  const buttons = boxes.map((b) => b.querySelector('[data-type="amen"]'));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
    del: (k) => { try { localStorage.removeItem(k); } catch {} },
  };
  const LEFT = `amen-left:${slug}`;
  const REWARD = `amen-reward:${slug}`;

  const saved = Number(store.get(LEFT));
  // a saved countdown larger than the current setting (admin lowered it) is capped
  let left = store.get(LEFT) !== null && saved >= 0 ? Math.min(saved, CLICKS) : CLICKS;

  const paint = () => buttons.forEach((btn) => btn.setAttribute('aria-pressed', String(left === 0)));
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
  const holder = dialog.querySelector('[data-video]');
  const hint = dialog.querySelector('[data-hint]');
  const share = dialog.querySelector('[data-share]');
  let watchTimer;
  let playerTalks = false; // true once the YouTube player sends us events

  const unlockShare = () => {
    clearTimeout(watchTimer);
    if (!share.hidden) return;
    hint.hidden = true;
    share.hidden = false;
    share.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); // short screens: bring the button into view
  };

  // YouTube iframe API over postMessage: state 0 = ended
  addEventListener('message', (e) => {
    if (!/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
    let data;
    try { data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
    playerTalks = true;
    if ((data.event === 'onStateChange' && data.info === 0) || data.info?.playerState === 0) unlockShare();
  });

  const showReward = () => {
    store.del(REWARD);
    hint.hidden = false;
    share.hidden = true;
    const id = String(cfg.video || '').match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/|live\/)([\w-]{11})/)?.[1];
    holder.classList.toggle('vertical', /shorts\//.test(cfg.video || ''));
    if (id) {
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
      f.title = 'Reward video';
      f.allow = 'autoplay; encrypted-media; picture-in-picture';
      f.allowFullscreen = true;
      // ask the player to send state events to this page
      f.addEventListener('load', () => f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'reward' }), '*'));
      holder.replaceChildren(f);
    } else {
      holder.innerHTML = '<p class="reward-placeholder">Your reward video will play here.</p>';
    }
    // fallback: if the player never reports in (blocked, no video), unlock after the watch time
    watchTimer = setTimeout(() => { if (!playerTalks) unlockShare(); }, (cfg.watchSeconds ?? 10) * 1000);
    dialog.showModal();
  };
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); }); // backdrop click
  dialog.addEventListener('close', () => { clearTimeout(watchTimer); holder.replaceChildren(); }); // stop the video

  // share to WhatsApp, then open a new post (one this visitor hasn't finished yet, if any)
  dialog.querySelector('[data-share-wa]').addEventListener('click', () => {
    const url = `${location.origin}/moments/${slug}/`;
    const text = cfg.shareMessage
      .replaceAll('{quote}', cfg.quote)
      .replaceAll('{reference}', cfg.reference)
      .replaceAll('{url}', url);
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    const fresh = cfg.next.filter((s) => store.get(`amen-left:${s}`) !== '0');
    const pool = fresh.length ? fresh : cfg.next;
    if (pool.length) location.href = `/moments/${pool[Math.floor(Math.random() * pool.length)]}/`;
  });

  paint();
  if (left === 0 && store.get(REWARD)) showReward();

  buttons.forEach((btn) => btn.addEventListener('click', () => {
    if (left === 0) return;
    left -= 1;
    store.set(LEFT, String(left));
    let save;
    if (left === 0) {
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
    if (window.open(location.href, '_blank')) { location.href = cfg.redirectUrl; return; }

    if (save) {
      save.then((r) => { if (!r.ok) throw new Error(); })
        .catch(() => {
          left = 1; store.set(LEFT, '1'); store.del(REWARD); paint();
          btn.closest('[data-reactions]').querySelector('.react-error').textContent =
            'Your Amen didn’t go through. Check your connection and try again.';
        });
      if (left === 0) showReward();
    }
  }));
}
