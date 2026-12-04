import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ARTWORK_KEYS, Artwork } from '../../../src/game/Artwork'

const drawn = (art: string) => render(<Artwork art={art} />).container.querySelector('svg')!

describe('artwork', () => {
  it.each(ARTWORK_KEYS)('draws %s, hidden from assistive technology', (key) => {
    const svg = drawn(key)
    expect(svg.getAttribute('data-art')).toBe(key)
    expect(svg.childElementCount).toBeGreaterThan(0)
    expect(svg).toHaveAttribute('aria-hidden', 'true')
  })
  it.each(['unknown', 'toString', ''])('falls back to generic for "%s"', (key) => {
    expect(drawn(key).getAttribute('data-art')).toBe('generic')
  })
})
