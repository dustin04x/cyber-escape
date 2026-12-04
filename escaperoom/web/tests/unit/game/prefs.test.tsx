import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Game } from '../../../src/game/Game'
import { SAVE_KEY } from '../../../src/game/state'
import { I18nProvider } from '../../../src/i18n/I18n'
import { fixture } from './fixture'

const content = fixture()
const settle = () => act(() => new Promise((done) => setTimeout(done, 20)))
const mount = (hash = '') => {
  window.history.replaceState(null, '', `/${hash}`)
  const view = render(
    <I18nProvider>
      <Game content={content} />
    </I18nProvider>,
  )
  return { user: userEvent.setup(), ...view }
}

describe('saved game and settings', () => {
  beforeEach(() => window.localStorage.clear())
  afterEach(() => vi.restoreAllMocks())

  it('keeps choices across a reload and offers to resume', async () => {
    const first = mount('#/year/2010')
    await first.user.click(screen.getByRole('button', { name: /^Aider/ }))
    first.unmount()
    const { user } = mount()
    await user.click(screen.getByRole('button', { name: 'Reprendre' }))
    await settle()
    expect(screen.getByRole('heading', { level: 1, name: 'FR title 2' })).toBeInTheDocument()
  })

  it('asks twice before a new game erases a save', async () => {
    window.localStorage.setItem(SAVE_KEY, '{"v":1,"mode":"all","choices":{"card-a":{"side":"help"}}}')
    const { user } = mount()
    await user.click(screen.getByRole('button', { name: 'Jouer les 3 cartes' }))
    expect(window.localStorage.getItem(SAVE_KEY)).toContain('card-a')
    await user.click(screen.getByRole('button', { name: 'Confirmer : tout effacer' }))
    await settle()
    expect(window.localStorage.getItem(SAVE_KEY)).not.toContain('card-a')
  })

  it('ignores a corrupt save', () => {
    window.localStorage.setItem(SAVE_KEY, '{oops')
    mount()
    expect(screen.queryByRole('button', { name: 'Reprendre' })).toBeNull()
  })

  it('still plays when storage is blocked, and says so', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const { user } = mount('#/year/2010')
    expect(screen.getByText('La partie ne sera pas gardée.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^Aider/ }))
    expect(screen.getByRole('heading', { level: 1, name: 'Tu as fait fleurir cette invention' })).toBeInTheDocument()
  })

  it('easy reading uses the plain text and shows one idea, then more', async () => {
    const { user } = mount('#/year/2010')
    await user.click(screen.getByRole('button', { name: 'Réglages' }))
    await user.click(screen.getByRole('button', { name: 'Lecture facile' }))
    expect(screen.getByText('FR easy 1.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^La face sombre/ }))
    await user.click(screen.getByRole('button', { name: 'Qui est touché ?' }))
    expect(screen.queryByText('FR bad 1 two.')).toBeNull()
    expect(screen.getByRole('heading', { name: 'En 2040' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Voir plus' }))
    expect(screen.getByText('FR bad 1 two.')).toBeInTheDocument()
  })

  it('switching language keeps the card and the choice, and sets the page language', async () => {
    const { user } = mount('#/year/2010')
    await user.click(screen.getByRole('button', { name: /^Aider/ }))
    await user.click(screen.getByRole('button', { name: 'EN, English' }))
    expect(screen.getByRole('heading', { level: 1, name: 'You made this invention bloom' })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('en')
  })

  it('calm motion starts from the system setting', async () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduced-motion'), addEventListener() {}, removeEventListener() {} }))
    mount()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Réglages' }))
    expect(screen.getByRole('button', { name: 'Animations calmes' })).toHaveAttribute('aria-pressed', 'true')
    vi.unstubAllGlobals()
  })
})
