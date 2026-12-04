import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { Planet } from '../../../src/game/Ending'
import { Game } from '../../../src/game/Game'
import { I18nProvider } from '../../../src/i18n/I18n'
import { fixture } from './fixture'

const content = fixture()
const settle = () => act(() => new Promise((done) => setTimeout(done, 20)))
const mount = (hash = '') => {
  window.history.replaceState(null, '', `/${hash}`)
  render(
    <I18nProvider>
      <Game content={content} />
    </I18nProvider>,
  )
  return userEvent.setup()
}

describe('the 2046 ending', () => {
  beforeEach(() => window.localStorage.clear())

  it('asks for a card when none was played', () => {
    mount('#/2046')
    expect(screen.getByRole('heading', { level: 1, name: 'Joue au moins une carte.' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Rejouer' })).toBeNull()
  })

  it('a three-card file plays from the start to the ending, then replays after a confirmation', async () => {
    const user = mount()
    await user.click(screen.getByRole('button', { name: 'Jouer les 3 cartes' }))
    await settle()
    for (let i = 0; i < 3; i++) {
      await user.click(screen.getByRole('button', { name: /^Aider/ }))
      await user.click(screen.getByRole('button', { name: i === 2 ? 'Voir mon 2046' : 'Carte suivante' }))
      await settle()
    }
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Un 2046')
    expect(screen.getAllByRole('link', { name: /, tu as aidé$/ })).toHaveLength(3)
    expect(screen.getByText('aidées').closest('li')).toHaveTextContent('3 aidées')
    await user.click(screen.getByRole('button', { name: 'Rejouer' }))
    expect(screen.getByRole('button', { name: 'Confirmer : tout effacer' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Confirmer : tout effacer' }))
    await settle()
    expect(screen.getByRole('button', { name: 'Jouer les 3 cartes' })).toBeInTheDocument()
  })

  it('names the most damaged gauge, and a tile reopens its card', async () => {
    const user = mount('#/year/2010')
    await user.click(screen.getByRole('button', { name: /^La face sombre/ }))
    await user.click(screen.getByRole('link', { name: 'Mon 2046' }))
    await settle()
    expect(screen.getByRole('heading', { level: 1, name: 'Un 2046 fragile : santé a souffert.' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: '2020, FR title 2, pas encore joué' }))
    await settle()
    expect(screen.getByRole('heading', { level: 1, name: 'FR title 2' })).toBeInTheDocument()
  })

  it('the planet drawing follows the gauges', () => {
    const { container } = render(<Planet values={{ health: 100, planet: 0, freedom: 20, sharing: 0 }} />)
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('data-lit', '5')
    expect(svg).toHaveAttribute('data-gates', 'closed')
    expect(svg).toHaveAttribute('data-links', '0')
  })
})
