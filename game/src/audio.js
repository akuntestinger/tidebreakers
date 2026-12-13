// Procedural WebAudio sound effects — no audio files, created on first user gesture.

let audioContext = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (typeof window === 'undefined') return null;
  if (!audioContext) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return null;
    audioContext = new Factory();
  }
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

function tone(freqStart, freqEnd, duration, type = 'sine', volume = 0.12, delay = 0) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), start + duration);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function noiseBurst(duration, volume = 0.1, delay = 0) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(start);
}

export function playSelect() { tone(660, 880, 0.09, 'sine', 0.07); }
export function playStep() { tone(180, 120, 0.06, 'triangle', 0.05); }
export function playShot() { tone(320, 90, 0.16, 'square', 0.08); noiseBurst(0.1, 0.06); }
export function playSplash() { noiseBurst(0.35, 0.12); tone(300, 140, 0.3, 'sine', 0.05); }
export function playShock() { tone(1400, 220, 0.22, 'sawtooth', 0.09); tone(1900, 300, 0.18, 'square', 0.05, 0.05); }
export function playIgnite() { noiseBurst(0.45, 0.14); tone(160, 520, 0.35, 'sawtooth', 0.05); }
export function playThud() { tone(110, 45, 0.25, 'sine', 0.18); }
export function playVictory() {
  [523, 659, 784, 1046].forEach((freq, i) => tone(freq, freq, 0.34, 'triangle', 0.12, i * 0.14));
}
export function playDefeat() {
  [392, 330, 262, 196].forEach((freq, i) => tone(freq, freq * 0.94, 0.4, 'triangle', 0.11, i * 0.18));
}
