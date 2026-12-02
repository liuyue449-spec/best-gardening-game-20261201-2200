// Sunpatch Garden — tiny procedural sounds. No audio files: every blip is
// a WebAudio oscillator, so the game ships zero assets and stays offline.
let ctx = null;
let muted = false;

function ensureCtx() {
  if (ctx) return ctx;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioCtx();
  } catch {
    ctx = null;
  }
  return ctx;
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

// A short tone: frequency slides from `from` to `to` over `seconds`.
export function blip(from, to, seconds = 0.12, type = 'sine', volume = 0.12) {
  if (muted) return;
  const audio = ensureCtx();
  if (!audio) return;
  if (audio.state === 'suspended') audio.resume().catch(() => {});
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + seconds);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

export const sfx = {
  plant() { blip(320, 520, 0.12, 'triangle', 0.12); },
  water() {
    blip(900, 300, 0.25, 'sine', 0.08);
    setTimeout(() => blip(700, 260, 0.2, 'sine', 0.06), 90);
  },
  harvest() {
    blip(520, 780, 0.1, 'triangle', 0.12);
    setTimeout(() => blip(780, 1040, 0.12, 'triangle', 0.1), 90);
  },
  coin() {
    blip(880, 880, 0.07, 'square', 0.06);
    setTimeout(() => blip(1318, 1318, 0.12, 'square', 0.06), 80);
  },
  error() { blip(180, 120, 0.15, 'sawtooth', 0.07); },
  snail() { blip(500, 200, 0.2, 'sine', 0.08); },
  day() {
    blip(523, 523, 0.1, 'triangle', 0.08);
    setTimeout(() => blip(659, 659, 0.1, 'triangle', 0.08), 110);
    setTimeout(() => blip(784, 784, 0.16, 'triangle', 0.08), 220);
  },
  click() { blip(600, 600, 0.05, 'sine', 0.06); },
};
