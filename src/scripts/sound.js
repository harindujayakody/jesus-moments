// One sound engine for the site: soft looping Christmas music and the pen's writing sound.
// Browsers only allow sound once the visitor has tapped, clicked or pressed a key, so we try right
// away (some browsers allow it on sites people visit often) and again on the first interaction.
// Web Audio, not <audio loop>: an mp3 in an <audio> tag leaves a small gap at every loop.
import { season } from './season.js';

const MUSIC_VOLUME = 0.16; // background only: well under speech level
const WRITING_VOLUME = 0.32;
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
};
const POS = 'music-pos'; // where the song was when the last page closed (sessionStorage)

let on = store.get('sound') !== 'off';
let ctx;
let music; // { src, gain, startedAt, duration }
const buffers = {};
const listeners = new Set();

const context = () => {
  if (!ctx && window.AudioContext) ctx = new AudioContext();
  return ctx;
};
const load = (name) => (buffers[name] ??= fetch(`/audio/${name}.mp3`)
  .then((r) => r.arrayBuffer())
  .then((b) => context().decodeAudioData(b))
  .catch(() => null));

async function startMusic() {
  if (!on || music || season() === 'off' || !context()) return; // Christmas music only in the season
  const buffer = await load('christmas');
  if (!buffer || music || !on) return;
  const gain = ctx.createGain();
  gain.gain.value = 0.0001;
  gain.connect(ctx.destination);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  src.connect(gain);
  let offset = 0;
  try { offset = (Number(sessionStorage.getItem(POS)) || 0) % buffer.duration; } catch {}
  src.start(0, offset);
  music = { src, gain, startedAt: ctx.currentTime - offset, duration: buffer.duration };
  gain.gain.setTargetAtTime(MUSIC_VOLUME, ctx.currentTime, 1.2); // slow, gentle fade-in
}
function stopMusic() {
  if (!music) return;
  const { src, gain } = music;
  music = null;
  gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25);
  src.stop(ctx.currentTime + 1.2);
}

const wake = () => {
  context()?.resume?.();
  startMusic();
  if (ctx?.state === 'running') for (const t of ['pointerdown', 'keydown', 'touchend']) removeEventListener(t, wake);
};

export const soundOn = () => on;
export const onSoundChange = (fn) => listeners.add(fn);
export function toggleSound() {
  on = !on;
  store.set('sound', on ? 'on' : 'off');
  if (on) wake(); else stopMusic();
  listeners.forEach((fn) => fn(on));
}

// pen writing sound: { rest(ms) quiets it for a pause, stop() fades it out }
export function writing() {
  if (!on || !context()) return { rest() {}, stop() {} };
  let src;
  let gain;
  let stopped = false;
  load('writing').then((buffer) => {
    if (!buffer || stopped) return;
    gain = ctx.createGain();
    gain.gain.value = 0.0001;
    gain.connect(ctx.destination);
    src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.connect(gain);
    src.start(0, Math.random() * Math.max(0, buffer.duration - 4));
    gain.gain.setTargetAtTime(WRITING_VOLUME, ctx.currentTime, 0.08);
  });
  return {
    rest(ms) {
      if (!gain || !ms) return;
      const t = ctx.currentTime;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setTargetAtTime(0.0001, t + 0.04, 0.03);
      gain.gain.setTargetAtTime(WRITING_VOLUME, t + ms / 1000 - 0.05, 0.04);
    },
    stop() {
      stopped = true;
      if (!src) return;
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
      src.stop(ctx.currentTime + 0.8);
    },
  };
}

// remember the song position so the next page carries on from there
addEventListener('pagehide', () => {
  if (!music) return;
  try { sessionStorage.setItem(POS, String((ctx.currentTime - music.startedAt) % music.duration)); } catch {}
});

const begin = () => {
  for (const t of ['pointerdown', 'keydown', 'touchend']) addEventListener(t, wake, { passive: true });
  wake();
};
// a prerendered page is not on screen yet: start once the visitor actually opens it
if (document.prerendering) document.addEventListener('prerenderingchange', begin, { once: true });
else begin();
