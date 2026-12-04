import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Game } from '../../../src/game/Game'
import { parseRoute } from '../../../src/game/route'
import { I18nProvider } from '../../../src/i18n/I18n'
import { fixture } from './fixture'

const content = fixture()
const mount = () =>
  render(
    <I18nProvider>
      <Game content={content} />
    </I18nProvider>,
  )
// jsdom fires hashchange on a later task.
const settle = () => act(() => new Promise((done) => setTimeout(done, 20)))

describe('routes', () => {
  it('reads the three screens and treats anything else as the start', () => {
    expect(parseRoute('#/year/2012')).toEqual({ name: 'year', year: 2012 })
    expect(parseRoute('#/2046')).toEqual({ name: 'end' })
    for (const hash of ['', '#/', '#/year/12', '#/year/<script>']) expect(parseRoute(hash)).toEqual({ name: 'start' })
  })
})

describe('start and card screens', () => {
  it('counts come from the data, and the first card describes both choices', async () => {
    const user = userEvent.setup()
    mount()
    expect(screen.getByRole('button', { name: 'Visite courte (1 cartes)' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Jouer les 3 cartes' }))
    await settle()
    expect(screen.getByRole('heading', { level: 1, name: 'FR title 1' })).toHaveFocus()
    expect(screen.getByRole('button', { name: "Aider l'humanité. Santé en hausse, Planète en hausse." })).toBeVisible()
    expect(screen.getByRole('button', { name: 'La face sombre. Santé en baisse, Partage en baisse.' })).toBeVisible()
  })

  it('a choice moves the gauges and marks the year', async () => {
    const user = userEvent.setup()
    window.history.replaceState(null, '', '/#/year/2010')
    mount()
    await user.click(screen.getByRole('button', { name: /^Aider/ }))
    expect(screen.getByRole('meter', { name: 'Santé' })).toHaveAttribute('aria-valuenow', '92')
    expect(screen.getByRole('link', { name: '2010, FR title 1, tu as aidé' })).toBeVisible()
  })

  it('a year without a card shows the start screen', () => {
    window.history.replaceState(null, '', '/#/year/2011')
    mount()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Chaque succès a deux faces.')
  })
})
