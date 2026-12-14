// Synthesised sound: no audio files, just oscillators and filtered noise.
// Everything is created lazily on the first user gesture, as browsers require.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (typeof window === 'undefined') return null; // headless logic tests
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone({ freq, freqEnd, type = 'sine', seconds = 0.18, gain = 0.16, delay = 0 }) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const start = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, start + seconds);
  amp.gain.setValueAtTime(0, start);
  amp.gain.linearRampToValueAtTime(gain, start + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(amp).connect(ac.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

function noiseBurst({ seconds = 0.25, gain = 0.14, lowpass = 900, delay = 0 }) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const start = ac.currentTime + delay;
  const frames = Math.max(1, Math.floor(ac.sampleRate * seconds));
  const buffer = ac.createBuffer(1, frames, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  source.connect(filter).connect(amp).connect(ac.destination);
  source.start(start);
}

export const sfx = {
  castWhoosh() { noiseBurst({ seconds: 0.32, gain: 0.08, lowpass: 1600 }); },
  splash(big = false) {
    noiseBurst({ seconds: big ? 0.5 : 0.28, gain: big ? 0.22 : 0.13, lowpass: 750 });
    tone({ freq: big ? 240 : 340, freqEnd: 90, seconds: 0.22, gain: 0.07 });
  },
  bitePlip() {
    tone({ freq: 880, freqEnd: 1320, seconds: 0.12, gain: 0.16 });
    tone({ freq: 1320, freqEnd: 1760, seconds: 0.14, gain: 0.14, delay: 0.09 });
  },
  hookSet() { tone({ freq: 520, freqEnd: 240, type: 'triangle', seconds: 0.16, gain: 0.18 }); },
  reelClick() { tone({ freq: 1900, seconds: 0.03, type: 'square', gain: 0.035 }); },
  lineStrain() { tone({ freq: 140, freqEnd: 190, type: 'sawtooth', seconds: 0.2, gain: 0.045 }); },
  lineSnap() {
    tone({ freq: 1500, freqEnd: 180, type: 'square', seconds: 0.22, gain: 0.16 });
    noiseBurst({ seconds: 0.18, gain: 0.1, lowpass: 2400 });
  },
  catchChime(legendary = false) {
    const notes = legendary ? [523, 659, 784, 1046, 1318] : [659, 880, 1174];
    notes.forEach((freq, i) => tone({ freq, seconds: 0.34, gain: 0.15, delay: i * 0.11 }));
  },
  coinClink() {
    tone({ freq: 1568, seconds: 0.1, type: 'triangle', gain: 0.14 });
    tone({ freq: 2093, seconds: 0.16, type: 'triangle', gain: 0.12, delay: 0.07 });
  },
  buyThunk() { tone({ freq: 220, freqEnd: 140, type: 'triangle', seconds: 0.16, gain: 0.18 }); },
  denied() { tone({ freq: 196, seconds: 0.16, type: 'square', gain: 0.07 }); },
  dawnBird() {
    tone({ freq: 2400, freqEnd: 3200, seconds: 0.12, gain: 0.04 });
    tone({ freq: 2900, freqEnd: 2300, seconds: 0.14, gain: 0.035, delay: 0.16 });
  },
};
