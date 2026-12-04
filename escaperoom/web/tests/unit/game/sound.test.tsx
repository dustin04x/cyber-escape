import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Game } from '../../../src/game/Game'
import { I18nProvider } from '../../../src/i18n/I18n'
import { SoundEngine } from '../../../src/sound/engine'
import { fixture } from './fixture'

const mount = () => {
  window.history.replaceState(null, '', '/#/year/2010')
  render(
    <I18nProvider>
      <Game content={fixture()} />
    </I18nProvider>,
  )
  return userEvent.setup()
}

describe('sound', () => {
  beforeEach(() => window.localStorage.clear())
  afterEach(() => vi.restoreAllMocks())

  it('is off by default, then follows the choice and the repair', async () => {
    const enable = vi.spyOn(SoundEngine.prototype, 'enable').mockImplementation(() => {})
    const play = vi.spyOn(SoundEngine.prototype, 'play').mockImplementation(() => {})
    const user = mount()
    expect(enable).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Réglages' }))
    const toggle = screen.getByRole('button', { name: 'Son' })
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await user.click(toggle)
    expect(enable).toHaveBeenCalledOnce()
    await user.click(screen.getByRole('button', { name: /^La face sombre/ }))
    await user.click(screen.getByRole('button', { name: 'Qui est touché ?' }))
    await user.click(screen.getByRole('button', { name: 'Qui est touché ?' }))
    await user.click(screen.getByRole('button', { name: 'Protéger les personnes' }))
    expect(play.mock.calls.map((c) => c[0])).toEqual(['on', 'thud', 'tick'])
  })

  it('says so when the device has no sound', async () => {
    const user = mount()
    await user.click(screen.getByRole('button', { name: 'Réglages' }))
    await user.click(screen.getByRole('button', { name: 'Son' }))
    expect(screen.getByRole('status')).toHaveTextContent("Le son n'est pas disponible")
    expect(screen.getByRole('button', { name: 'Son' })).toHaveAttribute('aria-pressed', 'false')
  })
})
