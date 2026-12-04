// Small, deliberately quiet interface sounds synthesised with Web Audio.
// No external audio files, no loops, no background music. Because the source is
// code, there is nothing to license or download.

let context: AudioContext | null = null;
let muted = true;
let unlocked = false;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!context) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  if (context.state === "suspended") void context.resume();
  return context;
}

type ToneOptions = {
  freq: number;
  to?: number;
  duration: number;
  type?: OscillatorType;
  volume?: number;
  delay?: number;
};

function tone({ freq, to, duration, type = "sine", volume = 0.03, delay = 0 }: ToneOptions) {
  if (!unlocked || muted) return;
  const ctx = audio();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(24, to), start + duration);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function noise(duration: number, volume: number, cutoff = 1600) {
  if (!unlocked || muted) return;
  const ctx = audio();
  if (!ctx) return;
  const frames = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(cutoff, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(90, ctx.currentTime + duration);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

export const sfx = {
  /** Must be called from a real user gesture before any sound can play. */
  unlock() {
    unlocked = true;
  },
  setMuted(value: boolean) {
    muted = value;
  },
  isMuted() {
    return muted;
  },
  key() {
    tone({ freq: 1180, duration: 0.018, type: "square", volume: 0.006 });
  },
  error() {
    tone({ freq: 190, to: 92, duration: 0.22, type: "sawtooth", volume: 0.035 });
    tone({ freq: 96, to: 58, duration: 0.26, type: "triangle", volume: 0.03, delay: 0.02 });
  },
  glitch() {
    noise(0.14, 0.05, 2800);
  },
  beep(urgent = false) {
    tone({
      freq: urgent ? 1560 : 1040,
      duration: urgent ? 0.055 : 0.045,
      type: "square",
      volume: 0.014,
    });
  },
  blast() {
    noise(1.6, 0.26, 2200);
    tone({ freq: 82, to: 28, duration: 1.4, type: "sine", volume: 0.16 });
    tone({ freq: 140, to: 40, duration: 0.5, type: "triangle", volume: 0.07, delay: 0.03 });
  },
  success() {
    tone({ freq: 660, duration: 0.12, type: "sine", volume: 0.03 });
    tone({ freq: 990, duration: 0.2, type: "sine", volume: 0.025, delay: 0.12 });
  },
};
