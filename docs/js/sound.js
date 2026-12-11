// Chip sounds, made on the fly with the Web Audio API (no sound files, so it works offline).
// Browsers only allow sound after the person taps something, so unlock() is called on taps.
import { state } from './state.js';

let ctx = null;
let noise = null;

export function unlock() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      // A short burst of noise, reused for every click.
      const len = Math.floor(ctx.sampleRate * 0.09);
      noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch {}
}

export const audioReady = () => !!ctx && ctx.state === 'running';
const on = () => state.settings.sound !== false && audioReady();

// One clay chip landing on another: a bright tick with a little body under it.
export function chipClick({ gain = 0.5, pitch = 1, when = 0 } = {}) {
  if (!on()) return;
  const t = ctx.currentTime + when;
  const vary = 0.92 + Math.random() * 0.16;
  const p = pitch * vary;

  const src = ctx.createBufferSource();
  src.buffer = noise;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 3000 * p;
  bp.Q.value = 3.2;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
  src.connect(bp).connect(g).connect(ctx.destination);
  src.start(t, Math.random() * 0.03, 0.06);

  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(2400 * p, t);
  osc.frequency.exponentialRampToValueAtTime(1500 * p, t + 0.035);
  const og = ctx.createGain();
  og.gain.setValueAtTime(gain * 0.22, t);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
  osc.connect(og).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.05);
}

// The whole stack being knocked square: a lower, fuller clack.
export function stackClack({ gain = 0.6, when = 0 } = {}) {
  if (!on()) return;
  const t = ctx.currentTime + when;
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const lp = ctx.createBiquadFilter();
  lp.type = 'bandpass';
  lp.frequency.value = 1300;
  lp.Q.value = 1.4;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
  src.connect(lp).connect(g).connect(ctx.destination);
  src.start(t, 0, 0.09);
  // A few chips rattling into place right after.
  for (let i = 0; i < 3; i++) chipClick({ gain: gain * 0.35, pitch: 1.1, when: when + 0.018 + i * 0.016 });
}
