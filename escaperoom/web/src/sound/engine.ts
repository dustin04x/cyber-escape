// Synthesised sound with Web Audio. No audio file anywhere. See skills/tech-web-audio.md.
export type SoundEvent = 'on' | 'tick' | 'chime' | 'low' | 'thud'

/** Dictionary key of the caption shown with an event. Null means the sound carries no information. */
export const CAPTION_KEY: Readonly<Record<SoundEvent, 'capChime' | 'capThud' | null>> = {
  on: 'capChime',
  tick: null,
  chime: 'capChime',
  low: null,
  thud: 'capThud',
}

interface Voice {
  freq: number
  duration: number
  volume: number
  delay: number
}

export const VOICES: Readonly<Record<SoundEvent, readonly Voice[]>> = {
  on: [{ freq: 660, duration: 0.15, volume: 0.05, delay: 0 }],
  tick: [{ freq: 1000, duration: 0.03, volume: 0.01, delay: 0 }],
  chime: [
    { freq: 784, duration: 0.5, volume: 0.05, delay: 0 },
    { freq: 1175, duration: 0.7, volume: 0.04, delay: 0.12 },
  ],
  low: [{ freq: 220, duration: 0.3, volume: 0.05, delay: 0 }],
  thud: [{ freq: 110, duration: 0.5, volume: 0.08, delay: 0 }],
}

export type ContextFactory = () => AudioContext

export function browserContext(): AudioContext {
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) throw new Error('Web Audio is not available')
  return new Ctor()
}

export class SoundEngine {
  private ctx: AudioContext | null = null

  constructor(private readonly factory: ContextFactory = browserContext) {}

  get active(): boolean {
    return this.ctx !== null
  }

  /** Creates the audio context. Call it inside the click that switches sound on. Throws if unsupported. */
  enable(): void {
    if (this.ctx) return
    this.ctx = this.factory()
    if (this.ctx.state === 'suspended') void this.ctx.resume()
  }

  disable(): void {
    const ctx = this.ctx
    this.ctx = null
    if (ctx) void ctx.close()
  }

  play(event: SoundEvent): void {
    const ctx = this.ctx
    if (!ctx) return
    for (const v of VOICES[event]) {
      const start = ctx.currentTime + v.delay
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = v.freq
      gain.gain.setValueAtTime(v.volume, start)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + v.duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.onended = () => {
        osc.disconnect()
        gain.disconnect()
      }
      osc.start(start)
      osc.stop(start + v.duration + 0.02)
    }
  }
}
