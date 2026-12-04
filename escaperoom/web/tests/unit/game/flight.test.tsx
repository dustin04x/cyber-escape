import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Game } from '../../../src/game/Game'
import { fitPose, type Box, type View } from '../../../src/game/flight'
import { I18nProvider } from '../../../src/i18n/I18n'
import { fixture } from './fixture'

const content = fixture()

/** The edges of the drawn card, from its pose. */
function edges(card: Box, view: View, dx: number) {
  const p = fitPose(dx, card, view)
  const a = (Math.abs(p.tilt) * Math.PI) / 180
  const w = (card.width * Math.cos(a) + card.height * Math.sin(a)) * p.scale
  const h = (card.height * Math.cos(a) + card.width * Math.sin(a)) * p.scale
  const cx = card.left + card.width / 2 + p.x
  const cy = card.top + card.height / 2 + p.y
  return { left: cx - w / 2, right: cx + w / 2, top: cy - h / 2, bottom: cy + h / 2, view }
}

describe('the card is never cut off', () => {
  it.each([
    ['desktop', { left: 640, top: 220, width: 640, height: 750 }, { width: 1920, height: 1080 }],
    ['phone', { left: 14, top: 200, width: 362, height: 540 }, { width: 390, height: 844 }],
    ['small phone', { left: 14, top: 170, width: 292, height: 310 }, { width: 320, height: 568 }],
  ])('%s: the whole card stays in the window however far it is pulled', (_name, card, view) => {
    for (let dx = -2000; dx <= 2000; dx += 10) {
      const e = edges(card, view, dx)
      expect(e.left).toBeGreaterThanOrEqual(0)
      expect(e.right).toBeLessThanOrEqual(view.width)
      expect(e.top).toBeGreaterThanOrEqual(0)
      expect(e.bottom).toBeLessThanOrEqual(view.height)
    }
  })

  it('does not move or shrink a card at rest', () => {
    expect(fitPose(0, { left: 14, top: 200, width: 362, height: 540 }, { width: 390, height: 844 })).toEqual({ x: 0, y: 0, tilt: 0, scale: 1 })
  })
})

describe('the departing card', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.history.replaceState(null, '', '/#/year/2010')
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  const open = () => {
    render(
      <I18nProvider>
        <Game content={content} />
      </I18nProvider>,
    )
    fireEvent.click(document.querySelector('button[data-side="help"]')!)
  }

  it('fades over a result that is already there, takes no input and then leaves', () => {
    open()
    const ghost = document.querySelector('.flight')!
    expect(ghost).toHaveAttribute('aria-hidden', 'true')
    expect(ghost).toHaveAttribute('inert')
    expect(ghost.querySelector('[tabindex]')).toBeNull()
    expect(document.querySelector('.play')).toBeNull()
    expect(document.querySelector('.bloom')).not.toBeNull()
    vi.advanceTimersByTime(1600)
    expect(document.querySelector('.flight')).toBeNull()
  })

  it('is gone at once when the visitor takes the other side or moves on', () => {
    open()
    fireEvent.click(screen.getByRole('button', { name: 'Carte suivante' }))
    fireEvent(window, new HashChangeEvent('hashchange'))
    expect(document.querySelector('.flight')).toBeNull()
  })
})
