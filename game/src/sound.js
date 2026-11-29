// Synthesised sound effects with plain WebAudio: no audio files, nothing to download.
// Every call is guarded — in a headless capture or a muted tab the game plays on silently.

export function createSound() {
  return { ctx: null, muted: false, master: null };
}

function ensureCtx(sound) {
  if (sound.ctx) return sound.ctx;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    sound.ctx = new Ctx();
    sound.master = sound.ctx.createGain();
    sound.master.gain.value = 0.5;
    sound.master.connect(sound.ctx.destination);
  } catch {
    return null;
  }
  return sound.ctx;
}

function tone(sound, freq, freqEnd, duration, type, volume, delay) {
  const ctx = ensureCtx(sound);
  if (!ctx || sound.muted) return;
  try {
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + duration);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(sound.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

function noise(sound, duration, volume, filterFreq, delay) {
  const ctx = ensureCtx(sound);
  if (!ctx || sound.muted) return;
  try {
    const t0 = ctx.currentTime + (delay || 0);
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(sound.master);
    source.start(t0);
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

/** Play one queued cue by name. */
export function playSound(sound, name) {
  if (sound.muted) return;
  switch (name) {
    case 'hit':
      noise(sound, 0.09, 0.5, 900);
      tone(sound, 160, 60, 0.12, 'sine', 0.55);
      break;
    case 'block':
      tone(sound, 1180, 900, 0.07, 'square', 0.16);
      tone(sound, 1760, 1500, 0.05, 'square', 0.1);
      break;
    case 'special':
      tone(sound, 220, 880, 0.22, 'sawtooth', 0.18);
      noise(sound, 0.25, 0.2, 2400);
      break;
    case 'ko':
      tone(sound, 90, 28, 0.7, 'sine', 0.8);
      noise(sound, 0.5, 0.5, 500);
      tone(sound, 660, 660, 0.1, 'square', 0.12, 0.05);
      break;
    case 'bell':
      tone(sound, 1320, 1320, 0.35, 'sine', 0.28);
      tone(sound, 1980, 1980, 0.3, 'sine', 0.14);
      break;
    case 'win':
      tone(sound, 523, 523, 0.16, 'triangle', 0.25);
      tone(sound, 659, 659, 0.16, 'triangle', 0.25, 0.16);
      tone(sound, 784, 784, 0.3, 'triangle', 0.28, 0.32);
      break;
    case 'jump':
      tone(sound, 300, 520, 0.12, 'sine', 0.1);
      break;
    default:
      break;
  }
}

export function toggleMute(sound) {
  sound.muted = !sound.muted;
  return sound.muted;
}
