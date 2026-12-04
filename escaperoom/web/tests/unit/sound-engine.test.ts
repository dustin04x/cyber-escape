import { afterEach, describe, expect, it, vi } from 'vitest'
import { CAPTION_KEY, SoundEngine, VOICES, type SoundEvent } from '../../src/sound/engine'
import { installFakeAudio } from './fake-audio'

afterEach(() => vi.unstubAllGlobals())

describe('sound engine', () => {
  it('creates no audio context until it is enabled, and plays nothing before', () => {
    const log = installFakeAudio()
    const engine = new SoundEngine()
    engine.play('chime')
    expect(log.created).toBe(0)
    expect(log.voices).toEqual([])
    expect(engine.active).toBe(false)
  })

  it('creates one context on enable and closes it on disable', () => {
    const log = installFakeAudio()
    const engine = new SoundEngine()
    engine.enable()
    engine.enable()
    expect(log.created).toBe(1)
    engine.disable()
    expect(log.closed).toBe(1)
    engine.play('thud')
    expect(log.voices).toEqual([])
  })

  it('plays the frequencies of the design table', () => {
    const log = installFakeAudio()
    const engine = new SoundEngine()
    engine.enable()
    const played = (e: SoundEvent) => {
      log.voices.length = 0
      engine.play(e)
      return log.voices.map((v) => v.freq)
    }
    expect(played('on')).toEqual([660])
    expect(played('tick')).toEqual([1000])
    expect(played('low')).toEqual([220])
    expect(played('thud')).toEqual([110])
    const chime = played('chime')
    expect(chime).toHaveLength(2)
    expect(chime[1]).toBeGreaterThan(chime[0]!)
  })

  it('keeps the volume low and gives a caption to every sound that carries information', () => {
    for (const voices of Object.values(VOICES)) for (const v of voices) expect(v.volume).toBeLessThanOrEqual(0.08)
    expect(CAPTION_KEY).toEqual({ on: 'capChime', tick: null, chime: 'capChime', low: null, thud: 'capThud' })
  })

  it('throws on enable when Web Audio is missing, so the page can say so', () => {
    vi.stubGlobal('AudioContext', undefined)
    window.AudioContext = undefined as unknown as typeof AudioContext
    expect(() => new SoundEngine().enable()).toThrow()
  })
})
