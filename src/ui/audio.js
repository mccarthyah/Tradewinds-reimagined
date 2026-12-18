// Tiny procedural sound engine — no audio files, all synthesised.
let ctx = null;
let enabled = true;
let master = null;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.22;
  master.connect(ctx.destination);
  return ctx;
}

export function setSound(on) {
  enabled = on;
  if (master) master.gain.value = on ? 0.22 : 0;
}

export function soundEnabled() {
  return enabled;
}

export function unlockAudio() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume();
}

function tone({ freq = 440, type = 'sine', dur = 0.18, gain = 0.5, slide = 0, delay = 0 }) {
  if (!enabled) return;
  const c = ensure();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise({ dur = 0.4, gain = 0.4, filter = 900, q = 0.7, delay = 0 }) {
  if (!enabled) return;
  const c = ensure();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buffer = c.createBuffer(1, len, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buffer;
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = filter;
  bp.Q.value = q;
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(bp).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  click() {
    tone({ freq: 520, type: 'triangle', dur: 0.07, gain: 0.18, slide: -80 });
  },
  coin() {
    tone({ freq: 1180, type: 'triangle', dur: 0.1, gain: 0.2 });
    tone({ freq: 1560, type: 'sine', dur: 0.16, gain: 0.14, delay: 0.05 });
  },
  sell() {
    tone({ freq: 880, type: 'triangle', dur: 0.1, gain: 0.18 });
    tone({ freq: 1320, type: 'sine', dur: 0.2, gain: 0.13, delay: 0.06 });
    tone({ freq: 1760, type: 'sine', dur: 0.24, gain: 0.08, delay: 0.12 });
  },
  sail() {
    noise({ dur: 1.1, gain: 0.16, filter: 500 });
    tone({ freq: 220, type: 'sine', dur: 1.2, gain: 0.06, slide: 90 });
  },
  cannon() {
    noise({ dur: 0.5, gain: 0.5, filter: 220 });
    tone({ freq: 90, type: 'sine', dur: 0.4, gain: 0.35, slide: -50 });
  },
  hit() {
    noise({ dur: 0.28, gain: 0.33, filter: 600 });
  },
  defeat() {
    tone({ freq: 330, type: 'sawtooth', dur: 0.5, gain: 0.18, slide: -180 });
    tone({ freq: 220, type: 'triangle', dur: 0.8, gain: 0.16, slide: -100, delay: 0.15 });
  },
  victory() {
    [523, 659, 784, 1046].forEach((f, i) =>
      tone({ freq: f, type: 'triangle', dur: 0.4, gain: 0.14, delay: i * 0.09 }),
    );
  },
  toast() {
    tone({ freq: 740, type: 'sine', dur: 0.12, gain: 0.1, slide: 120 });
  },
  page() {
    noise({ dur: 0.25, gain: 0.08, filter: 2400, q: 0.4 });
  },
  gulls() {
    tone({ freq: 1500, type: 'sine', dur: 0.14, gain: 0.05, slide: -400 });
    tone({ freq: 1350, type: 'sine', dur: 0.12, gain: 0.04, slide: -300, delay: 0.35 });
  },
};
