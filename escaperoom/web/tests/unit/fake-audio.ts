import { vi } from 'vitest'

export interface FakeVoice {
  freq: number
  start: number
}

/** A stand-in for AudioContext that records what would be played. */
export function installFakeAudio() {
  const log = { created: 0, closed: 0, voices: [] as FakeVoice[] }
  class FakeAudioContext {
    state = 'running'
    currentTime = 0
    destination = {}
    constructor() {
      log.created++
    }
    resume() {
      return Promise.resolve()
    }
    close() {
      log.closed++
      return Promise.resolve()
    }
    createGain() {
      return {
        gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
        connect: () => {},
        disconnect: () => {},
      }
    }
    createOscillator() {
      const osc = {
        type: '',
        frequency: { value: 0 },
        onended: null as null | (() => void),
        connect: () => {},
        disconnect: () => {},
        start(at: number) {
          log.voices.push({ freq: osc.frequency.value, start: at })
        },
        stop: () => {},
      }
      return osc
    }
  }
  vi.stubGlobal('AudioContext', FakeAudioContext)
  window.AudioContext = FakeAudioContext as unknown as typeof AudioContext
  return log
}
