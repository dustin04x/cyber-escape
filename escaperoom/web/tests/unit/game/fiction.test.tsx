import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { Game } from '../../../src/game/Game'
import { I18nProvider } from '../../../src/i18n/I18n'
import { fixture } from './fixture'

// The 2030 card of the fixture is imagined.
const mount = (hash: string) => {
  window.history.replaceState(null, '', `/${hash}`)
  render(
    <I18nProvider>
      <Game content={fixture()} />
    </I18nProvider>,
  )
  return userEvent.setup()
}

describe('imagined cards', () => {
  beforeEach(() => window.localStorage.clear())

  it('say so on the card, the rail and both results, with no facts or sources', async () => {
    const user = mount('#/year/2030')
    expect(screen.getByText('Fiction : ce que nous imaginons')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Ce que nous imaginons' })).toBeInTheDocument()
    expect(screen.queryByText("Ce qui s'est passé")).toBeNull()
    expect(screen.queryByText('Sources')).toBeNull()
    expect(screen.getByRole('link', { name: '2030, FR title 3, imaginé, pas encore joué' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^Aider/ }))
    expect(screen.getByText('2030, FR title 3 (imaginé)')).toBeInTheDocument()
    expect(screen.getByText('Scénario imaginé, pas un fait')).toBeInTheDocument()
    expect(screen.queryByText('Sources')).toBeNull()
  })

  it('a real card keeps its facts and sources', () => {
    mount('#/year/2010')
    expect(screen.queryByText('Fiction : ce que nous imaginons')).toBeNull()
    expect(screen.getByText('Sources')).toBeInTheDocument()
  })

  it('any year can be opened from the start screen', () => {
    mount('')
    expect(screen.getByText('Aller à une année')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '2030, FR title 3, imaginé, pas encore joué' })).toHaveAttribute('href', '#/year/2030')
  })
})
