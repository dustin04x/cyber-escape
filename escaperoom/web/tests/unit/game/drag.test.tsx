import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { Game } from '../../../src/game/Game'
import { dragSide } from '../../../src/game/useDrag'
import { I18nProvider } from '../../../src/i18n/I18n'
import { fixture } from './fixture'

const content = fixture()

describe('drag', () => {
  beforeEach(() => window.localStorage.clear())

  it('commits only past 30 % of the width', () => {
    expect(dragSide(90, 300)).toBeNull()
    expect(dragSide(91, 300)).toBe('help')
    expect(dragSide(-91, 300)).toBe('harm')
  })

  // jsdom has no layout (width 0): this checks the wiring, the browser test checks distances.
  it('a vertical move is not a drag', () => {
    window.history.replaceState(null, '', '/#/year/2010')
    render(
      <I18nProvider>
        <Game content={content} />
      </I18nProvider>,
    )
    const card = screen.getByRole('article')
    const at = (clientX: number, clientY: number) => ({ clientX, clientY, pointerId: 1, isPrimary: true, button: 0 })
    fireEvent.pointerDown(card, at(0, 0))
    fireEvent.pointerMove(card, at(10, 60))
    fireEvent.pointerUp(card, at(10, 60))
    expect(screen.getByRole('article')).toBeInTheDocument()
  })
})
