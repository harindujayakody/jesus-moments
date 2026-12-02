// Christmas: header countdown / "Merry Christmas", the sound button and a light snowfall (skipped for reduced motion).
import { soundOn, toggleSound, onSoundChange } from './sound.js';
import { season } from './season.js';

const mode = season();
const box = document.querySelector('.xmas');
if (mode === 'off') {
  box?.remove();
  document.querySelector('.garland')?.remove();
} else if (box) {
  box.dataset.mode = mode;
  if (mode === 'countdown') {
    const cells = Object.fromEntries([...box.querySelectorAll('[data-unit]')].map((b) => [b.dataset.unit, b]));
    const tick = () => {
      const now = new Date();
      const left = new Date(now.getFullYear(), 11, 25) - now; // midnight on the 25th, visitor's time
      if (left <= 0) { box.dataset.mode = 'merry'; return; }
      const values = { d: Math.floor(left / 864e5), h: Math.floor(left / 36e5) % 24, m: Math.floor(left / 6e4) % 60, s: Math.floor(left / 1e3) % 60 };
      for (const [u, v] of Object.entries(values)) {
        const text = String(v).padStart(2, '0');
        if (cells[u].textContent === text) continue;
        cells[u].textContent = text;
        cells[u].parentElement.classList.remove('tick');
        void cells[u].offsetWidth; // restart the little pop
        cells[u].parentElement.classList.add('tick');
      }
      setTimeout(tick, 1000 - (Date.now() % 1000) + 5); // on the second
    };
    tick();
  }
}

const button = document.querySelector('.sound-toggle');
if (button) {
  const show = (on) => {
    button.setAttribute('aria-pressed', String(on));
    button.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
  };
  show(soundOn());
  onSoundChange(show);
  button.addEventListener('click', toggleSound);
}

// snow: a few dozen soft flakes on one canvas, drawn only while the tab is visible
function snow() {
  const canvas = Object.assign(document.createElement('canvas'), { className: 'snow' });
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const g = canvas.getContext('2d');
  const dpr = Math.min(2, devicePixelRatio || 1);
  let w = 0;
  let h = 0;
  const size = () => {
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  size();
  addEventListener('resize', size, { passive: true });
  const count = w < 700 ? 22 : 40;
  const flake = (top) => ({
    x: Math.random() * w, y: top ? -10 : Math.random() * h,
    r: 1 + Math.random() * 2.2, speed: 0.25 + Math.random() * 0.55,
    sway: Math.random() * Math.PI * 2, swaySpeed: 0.004 + Math.random() * 0.01, alpha: 0.55 + Math.random() * 0.4,
  });
  const flakes = Array.from({ length: count }, () => flake(false));
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(3, (now - last) / 16.7); // steady speed whatever the frame rate
    last = now;
    g.clearRect(0, 0, w, h);
    for (const f of flakes) {
      f.y += f.speed * dt;
      f.sway += f.swaySpeed * dt;
      f.x += Math.sin(f.sway) * 0.35 * dt;
      if (f.y > h + 10) Object.assign(f, flake(true));
      // white flake with a faint blue-grey rim, so it shows on the light page
      g.beginPath();
      g.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      g.fillStyle = `rgb(255 255 255 / ${f.alpha})`;
      g.fill();
      g.lineWidth = 0.6;
      g.strokeStyle = `rgb(130 150 185 / ${f.alpha * 0.45})`;
      g.stroke();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

if (mode !== 'off' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  // after the page has loaded, so the snow never slows the first paint
  const later = () => (window.requestIdleCallback ?? setTimeout)(snow);
  if (document.readyState === 'complete') later();
  else addEventListener('load', later, { once: true });
}
