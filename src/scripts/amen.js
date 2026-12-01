// Amen button on the single post page (one above the image, one below, kept in sync).
// Settings come from /admin via the #amen-config JSON on the page.
// Each click counts down silently (clicks → 0), a copy of this page opens in a new tab and this
// tab goes to redirectUrl. The last click counts one Amen and the new tab opens the reward popup:
// the video plus a WhatsApp share button that sends the message and opens another post.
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
  const TIME = `amen-time:${slug}`; // when this post was last clicked
  // progress (countdown, or a finished Amen) is forgotten this long after the last click; 0 = never
  const EXPIRE = Math.max(0, cfg.resetMinutes ?? 3) * 60_000;
  const expired = (s) => EXPIRE > 0 && !(Date.now() - Number(store.get(`amen-time:${s}`) || 0) < EXPIRE);

  if (store.get(LEFT) !== null && expired(slug)) [LEFT, REWARD, TIME].forEach(store.del);
  const saved = Number(store.get(LEFT));
  // a saved countdown larger than the current setting (admin lowered it) is capped
  let left = store.get(LEFT) !== null && saved >= 0 ? Math.min(saved, CLICKS) : CLICKS;

  const paint = () => buttons.forEach((btn) => btn.setAttribute('aria-pressed', String(left === 0)));
  // if the visitor stays on the page past the reset time, the button becomes clickable again
  let resetTimer;
  const scheduleReset = () => {
    clearTimeout(resetTimer);
    if (!EXPIRE || store.get(TIME) === null) return;
    const wait = Number(store.get(TIME)) + EXPIRE - Date.now();
    resetTimer = setTimeout(() => { [LEFT, REWARD, TIME].forEach(store.del); left = CLICKS; paint(); }, Math.max(0, wait));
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

  // ---------- reward popup: video plus the share panel, shown together ----------
  const dialog = document.getElementById('reward');
  const holder = dialog.querySelector('[data-video]');

  // Autoplay: browsers only allow sound right after a tap. Opened from an Amen tap -> play with sound;
  // opened on page load (the new tab) -> play muted, with a "Tap for sound" button over the video.
  const showReward = (fromTap = false) => {
    store.del(REWARD);
    const id = String(cfg.video || '').match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/|live\/)([\w-]{11})/)?.[1];
    holder.classList.toggle('vertical', /shorts\//.test(cfg.video || ''));
    if (id) {
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=${fromTap ? 0 : 1}&playsinline=1&rel=0&enablejsapi=1`;
      f.title = 'Reward video';
      f.allow = 'autoplay; encrypted-media; picture-in-picture';
      f.allowFullscreen = true;
      holder.replaceChildren(f);
      if (!fromTap) {
        const sound = document.createElement('button');
        sound.type = 'button';
        sound.className = 'tap-sound';
        sound.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg> Tap for sound';
        sound.addEventListener('click', () => {
          const cmd = (func) => f.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args: [] }), '*');
          cmd('unMute');
          cmd('playVideo');
          sound.remove();
        });
        holder.append(sound);
      }
    } else {
      holder.innerHTML = '<p class="reward-placeholder">Your reward video will play here.</p>';
    }
    dialog.showModal();
  };
  // small × (and Esc) close it with an exit animation; outside clicks don't close it
  const closeReward = () => {
    if (!dialog.open || dialog.classList.contains('closing')) return;
    if (reduced) return dialog.close();
    dialog.classList.add('closing');
    // a timer, not animationend: that event doesn't reliably reach the dialog, which would leave an invisible modal blocking the page
    setTimeout(() => { dialog.close(); dialog.classList.remove('closing'); }, 320); // = the reward-out animation

  };
  dialog.querySelector('[data-close]').addEventListener('click', closeReward);
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); closeReward(); }); // Esc
  dialog.addEventListener('close', () => holder.replaceChildren()); // stop the video

  // share to WhatsApp, then open a new post (one this visitor hasn't finished yet, if any)
  dialog.querySelector('[data-share-wa]').addEventListener('click', () => {
    const url = `${location.origin}/moments/${slug}/`;
    const text = cfg.shareMessage
      .replaceAll('{quote}', cfg.quote)
      .replaceAll('{reference}', cfg.reference)
      .replaceAll('{url}', url);
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    const fresh = cfg.next.filter((s) => store.get(`amen-left:${s}`) !== '0' || expired(s));
    const pool = fresh.length ? fresh : cfg.next;
    if (pool.length) location.href = `/moments/${pool[Math.floor(Math.random() * pool.length)]}/`;
  });

  paint();
  scheduleReset();
  if (left === 0 && store.get(REWARD)) showReward();

  buttons.forEach((btn) => btn.addEventListener('click', () => {
    if (left === 0) return;
    left -= 1;
    store.set(LEFT, String(left));
    store.set(TIME, String(Date.now()));
    scheduleReset();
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
      if (left === 0) showReward(true); // straight from the tap, so sound is allowed
    }
  }));
}
