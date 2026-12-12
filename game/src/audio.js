// audio.js — Lanternwick's generated sound: no audio files, just WebAudio
// oscillators. A soft step tick, a bright chime for a sun-seed, a low thud
// for thorns, and a small rising arpeggio when the gate opens.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, delay = 0, slideTo = null) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  unlock() { ensureContext(); },
  step() { tone(190 + Math.random() * 40, 0.05, 'triangle', 0.018); },
  bump() { tone(95, 0.09, 'sine', 0.05, 0, 70); },
  seed() { tone(880, 0.16, 'sine', 0.09); tone(1318, 0.22, 'sine', 0.07, 0.08); },
  flask() { tone(520, 0.14, 'sine', 0.07, 0, 780); },
  thorn() { tone(160, 0.18, 'sawtooth', 0.05, 0, 90); },
  chalk() { tone(1200, 0.05, 'square', 0.02); },
  dash() { tone(300, 0.16, 'triangle', 0.05, 0, 640); },
  gateOpen() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.24, 'sine', 0.08, i * 0.09)); },
  win() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.09, i * 0.11)); },
  lose() { [330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sine', 0.07, i * 0.14)); },
};
