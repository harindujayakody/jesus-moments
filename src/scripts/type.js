// The saying on a post page writes itself with a quill when it scrolls into view.
// Screen readers and search engines get the full text from the start; reduced motion skips it.
const quote = document.querySelector('.saying blockquote');
const card = quote?.closest('.saying');

// quill (Lucide "feather", ISC licence); its tip is at the bottom-left corner (2, 22)
const QUILL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12.67 19a2 2 0 0 0 1.416-.588l6.154-6.172a6 6 0 0 0-8.49-8.49L5.586 9.914A2 2 0 0 0 5 11.328V18a1 1 0 0 0 1 1z"/><path d="M16 8 2 22"/><path d="M17.5 15H9"/></svg>';

if (card && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const text = quote.textContent;
  const hidden = Object.assign(document.createElement('span'), { className: 'sr-only', textContent: text });
  const ink = document.createElement('span');
  ink.setAttribute('aria-hidden', 'true');
  const chars = [...text].map((c) => Object.assign(document.createElement('span'), { className: 'ink', textContent: c }));
  ink.append(...chars);
  const pen = Object.assign(document.createElement('span'), { className: 'pen', innerHTML: QUILL });
  pen.setAttribute('aria-hidden', 'true');
  quote.replaceChildren(hidden, ink, pen); // same text, same layout: nothing shifts
  card.classList.add('typing');

  const write = () => {
    const step = Math.min(38, 2600 / chars.length); // ms per character; long sayings finish in ~2.6s
    const start = performance.now();
    let shown = 0;
    // pen tip just after a character, near its baseline (end = false: just before it)
    const place = (c, end = true) => { pen.style.translate = `${c.offsetLeft + (end ? c.offsetWidth : 0)}px ${c.offsetTop + c.offsetHeight * 0.8}px`; };
    place(chars[0], false);
    card.classList.add('writing');
    const frame = (now) => {
      const target = Math.min(chars.length, Math.floor((now - start) / step) + 1);
      for (; shown < target; shown++) chars[shown].classList.add('on');
      place(chars[shown - 1]);
      if (shown < chars.length) requestAnimationFrame(frame);
      else setTimeout(() => card.classList.replace('writing', 'written'), 250);
    };
    requestAnimationFrame(frame);
  };
  const watch = () => new IntersectionObserver((entries, io) => {
    if (entries.some((e) => e.isIntersecting)) { io.disconnect(); write(); }
  }, { threshold: 0.5 }).observe(card);
  // a prerendered page isn't seen yet: wait until the visitor actually opens it
  if (document.prerendering) document.addEventListener('prerenderingchange', watch, { once: true });
  else watch();
}
