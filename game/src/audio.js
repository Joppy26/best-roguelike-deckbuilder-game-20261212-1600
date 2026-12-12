// Tiny WebAudio synth: whistle, clank, coin and thud. No audio files, no network.
let ctx = null;
let muted = false;

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  const ac = ensure(); if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator(); const g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.06, delay = 0, freq = 900) {
  const ac = ensure(); if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  card() { noise(0.07, 0.05, 0, 1800); tone(520, 0.06, 'triangle', 0.03); },
  couple() { tone(180, 0.1, 'square', 0.05, 90); noise(0.08, 0.07, 0.01, 500); },
  hit() { noise(0.12, 0.1, 0, 700); tone(140, 0.14, 'sawtooth', 0.05, 70); },
  block() { tone(320, 0.12, 'square', 0.04, 240); noise(0.05, 0.04, 0, 2400); },
  whistle() { tone(740, 0.22, 'sine', 0.06); tone(932, 0.22, 'sine', 0.045, null, 0.02); },
  coin() { tone(1320, 0.09, 'square', 0.035); tone(1760, 0.14, 'square', 0.03, null, 0.07); },
  hurt() { tone(220, 0.2, 'sawtooth', 0.07, 110); },
  turn() { tone(392, 0.1, 'triangle', 0.05); tone(587, 0.12, 'triangle', 0.05, null, 0.09); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.06, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.06, null, i * 0.16)); },
};
