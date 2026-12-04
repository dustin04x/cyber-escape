import { afterEach, describe, expect, it, vi } from 'vitest'
import { prefersMoreContrast, watchMoreContrast } from '../../src/design/prefs'

afterEach(() => vi.unstubAllGlobals())

function fakeMedia(matches: boolean) {
  const listeners = new Set<(e: { matches: boolean }) => void>()
  const query = {
    matches,
    addEventListener: (_: string, l: (e: { matches: boolean }) => void) => listeners.add(l),
    removeEventListener: (_: string, l: (e: { matches: boolean }) => void) => listeners.delete(l),
  }
  vi.stubGlobal('matchMedia', () => query)
  window.matchMedia = (() => query) as unknown as typeof window.matchMedia
  return { fire: (m: boolean) => listeners.forEach((l) => l({ matches: m })), count: () => listeners.size }
}

describe('contrast preference', () => {
  it('reads the system preference', () => {
    fakeMedia(true)
    expect(prefersMoreContrast()).toBe(true)
    fakeMedia(false)
    expect(prefersMoreContrast()).toBe(false)
  })

  it('calls back only when the preference turns on, and stops after cleanup', () => {
    const media = fakeMedia(false)
    const onMore = vi.fn()
    const stop = watchMoreContrast(onMore)
    media.fire(false)
    expect(onMore).not.toHaveBeenCalled()
    media.fire(true)
    expect(onMore).toHaveBeenCalledOnce()
    stop()
    expect(media.count()).toBe(0)
  })

  it('does nothing when matchMedia does not exist', () => {
    window.matchMedia = undefined as unknown as typeof window.matchMedia
    expect(prefersMoreContrast()).toBe(false)
    expect(() => watchMoreContrast(() => {})()).not.toThrow()
  })
})
