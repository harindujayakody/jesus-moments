// The saying on a post page writes itself with a ballpoint pen when it scrolls into view, with soft pen sounds.
// Screen readers and search engines get the full text from the start; reduced motion skips it.
const quote = document.querySelector('.saying blockquote');
const card = quote?.closest('.saying');

// ballpoint pen drawn diagonally; its tip is at (2, 30) of the 32x32 box
const PEN = `<svg viewBox="0 0 32 32">
  <path d="M2 30 4.6 23.6 8.4 27.4z" fill="#b8c0c9"/>
  <circle cx="2.3" cy="29.7" r="0.9" fill="#1f3a7a"/>
  <path d="M4.6 23.6 9 19.2 12.8 23 8.4 27.4z" fill="#2b2d35"/>
  <path d="M9 19.2 23.4 4.8 27.2 8.6 12.8 23z" fill="#2c4f9e"/>
  <path d="M9 19.2 23.4 4.8 24.6 6 10.2 20.4z" fill="#fff" opacity="0.25"/>
  <path d="M23.4 4.8 25.6 2.6a1.3 1.3 0 0 1 1.8 0l2 2a1.3 1.3 0 0 1 0 1.8L27.2 8.6z" fill="#1d3570"/>
  <path d="M25.8 7.4 17.4 15.8" stroke="#d7dce2" stroke-width="1.1" stroke-linecap="round"/>
</svg>`;
const SPEAKER = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <path d="M11 5 6 9H3v6h3l5 4z"/><path class="on" d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/><path class="off" d="m16 9 6 6m0-6-6 6"/>
</svg>`;

// pen-on-paper sound: short bursts of filtered noise, made in the browser (no audio files)
const pen = (() => {
  const store = { get: () => { try { return localStorage.getItem('pen-sound'); } catch { return null; } }, set: (v) => { try { localStorage.setItem('pen-sound', v); } catch {} } };
  let on = store.get() !== 'off';
  let ctx, noise;
  const setup = () => {
    if (ctx || !window.AudioContext) return;
    ctx = new AudioContext();
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  };
  // browsers only allow sound after the visitor has interacted with the page
  const wake = () => { setup(); ctx?.resume?.(); };
  for (const type of ['pointerdown', 'keydown', 'touchstart']) addEventListener(type, wake, { once: true, passive: true });
  return {
    get on() { return on; },
    toggle() { on = !on; store.set(on ? 'on' : 'off'); if (on) wake(); return on; },
    start: wake,
    // one stroke: louder and lower for punctuation, a whisper for letters
    stroke(strong) {
      if (!on || !ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.playbackRate.value = 0.8 + Math.random() * 0.4;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = (strong ? 2200 : 3200) + Math.random() * 1600;
      band.Q.value = 0.9;
      const gain = ctx.createGain();
      const peak = (strong ? 0.09 : 0.05) * (0.7 + Math.random() * 0.6);
      const length = (strong ? 0.07 : 0.035) + Math.random() * 0.02;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(peak, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
      src.connect(band).connect(gain).connect(ctx.destination);
      src.start(t, Math.random() * 0.05, length + 0.01);
    },
  };
})();

if (card && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const text = quote.textContent;
  const hidden = Object.assign(document.createElement('span'), { className: 'sr-only', textContent: text });
  const ink = document.createElement('span');
  ink.setAttribute('aria-hidden', 'true');
  const chars = [...text].map((c) => Object.assign(document.createElement('span'), { className: 'ink', textContent: c }));
  ink.append(...chars);
  const tip = Object.assign(document.createElement('span'), { className: 'pen', innerHTML: PEN });
  tip.setAttribute('aria-hidden', 'true');
  quote.replaceChildren(hidden, ink, tip); // same text, same layout: nothing shifts

  const sound = Object.assign(document.createElement('button'), { type: 'button', className: 'saying-sound', innerHTML: SPEAKER });
  const label = () => { sound.setAttribute('aria-pressed', String(pen.on)); sound.setAttribute('aria-label', pen.on ? 'Mute pen sound' : 'Play pen sound'); };
  label();
  sound.addEventListener('click', () => { pen.toggle(); label(); });
  card.append(sound);
  card.classList.add('typing');

  // calm handwriting pace: ~65ms a letter (a long saying takes a little longer), pauses after punctuation
  const step = Math.max(55, Math.min(75, 5600 / chars.length));
  const place = (c, end = true) => { tip.style.translate = `${c.offsetLeft + (end ? c.offsetWidth : 0)}px ${c.offsetTop + c.offsetHeight * 0.8}px`; };

  const write = () => {
    pen.start();
    place(chars[0], false);
    card.classList.add('writing');
    let i = 0;
    const next = () => {
      const c = chars[i];
      c.classList.add('on');
      place(c);
      const mark = /[.,;:!?”]/.test(c.textContent);
      if (c.textContent.trim()) pen.stroke(mark);
      i += 1;
      if (i < chars.length) setTimeout(next, step * (0.75 + Math.random() * 0.5) + (mark ? step * 4 : 0));
      else setTimeout(() => card.classList.replace('writing', 'written'), 350);
    };
    setTimeout(next, 250); // the pen lands, then starts writing
  };
  const watch = () => new IntersectionObserver((entries, io) => {
    if (entries.some((e) => e.isIntersecting)) { io.disconnect(); write(); }
  }, { threshold: 0.5 }).observe(card);
  // a prerendered page isn't seen yet: wait until the visitor actually opens it
  if (document.prerendering) document.addEventListener('prerenderingchange', watch, { once: true });
  else watch();
}
