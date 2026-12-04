import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { Game } from '../../../src/game/Game'
import { I18nProvider } from '../../../src/i18n/I18n'
import { fixture } from './fixture'

const content = fixture() // card-a: harm takes health -3 and sharing -1
const settle = () => act(() => new Promise((done) => setTimeout(done, 20)))
const mount = () => {
  window.history.replaceState(null, '', '/#/year/2010')
  render(
    <I18nProvider>
      <Game content={content} />
    </I18nProvider>,
  )
  return userEvent.setup()
}
const health = () => screen.getByRole('meter', { name: 'Santé' }).getAttribute('aria-valuenow')

describe('results', () => {
  beforeEach(() => window.localStorage.clear())

  it('the helpful side shows everything at once under the fiction label', async () => {
    const user = mount()
    await user.click(screen.getByRole('button', { name: /^Aider/ }))
    expect(screen.getByRole('heading', { level: 1, name: 'Tu as fait fleurir cette invention' })).toHaveFocus()
    expect(screen.getByText('Scénario imaginé, pas un fait')).toBeVisible()
    expect(screen.getByText('FR good 1 one.')).toBeInTheDocument()
    expect(screen.getByText('FR good 1 two.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'En 2040' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Qui est touché ?' })).toBeNull()
  })

  it('the harmful side is revealed one tap at a time, then can be repaired once', async () => {
    const user = mount()
    await user.click(screen.getByRole('button', { name: /^La face sombre/ }))
    expect(screen.getByRole('heading', { level: 1, name: "La face sombre l'emporte" })).toHaveFocus()
    expect(screen.getByText('Scénario imaginé, pas un fait')).toBeVisible()
    expect(screen.queryByText('FR bad 1 one.')).toBeNull()
    expect(screen.queryByRole('heading', { name: 'En 2040' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Qui est touché ?' }))
    expect(screen.getByText('FR bad 1 one.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Qui est touché ?' }))
    expect(screen.queryByRole('button', { name: 'Qui est touché ?' })).toBeNull()
    expect(health()).toBe('8')
    await user.click(screen.getByRole('button', { name: 'Protéger les personnes' }))
    expect(screen.getByRole('heading', { name: 'Bien visé.' })).toBeInTheDocument()
    expect(screen.getByText('FR repair 1.')).toBeInTheDocument()
    expect(health()).toBe('36')
    expect(screen.queryByRole('button', { name: 'Fixer des limites pour la planète' })).toBeNull()
    expect(screen.getByRole('link', { name: /face sombre, puis réparé/ })).toBeInTheDocument()
  })

  it('see the other side and change my choice replace, never add', async () => {
    const user = mount()
    await user.click(screen.getByRole('button', { name: /^Aider/ }))
    expect(health()).toBe('92')
    await user.click(screen.getByRole('button', { name: "Voir l'autre face" }))
    expect(health()).toBe('8')
    await user.click(screen.getByRole('button', { name: 'Changer mon choix' }))
    expect(health()).toBe('50')
    expect(screen.getByRole('button', { name: /^Aider/ })).toBeInTheDocument()
  })

  it('next card goes to the following year', async () => {
    const user = mount()
    await user.click(screen.getByRole('button', { name: /^Aider/ }))
    await user.click(screen.getByRole('button', { name: 'Carte suivante' }))
    await settle()
    expect(screen.getByRole('heading', { level: 1, name: 'FR title 2' })).toHaveFocus()
  })
})

describe('confetti', () => {
  beforeEach(() => window.localStorage.clear())

  it('bursts for the helpful side only, and not when motion is calm', async () => {
    const user = mount()
    await user.click(screen.getByRole('button', { name: /^La face sombre/ }))
    expect(document.querySelector('.confetti')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Changer mon choix' }))
    await user.click(screen.getByRole('button', { name: /^Aider/ }))
    expect(document.querySelector('.confetti')).not.toBeNull()
    await user.click(screen.getByRole('button', { name: 'Réglages' }))
    await user.click(screen.getByRole('button', { name: 'Animations calmes' }))
    expect(document.querySelector('.confetti')).toBeNull()
  })
})
