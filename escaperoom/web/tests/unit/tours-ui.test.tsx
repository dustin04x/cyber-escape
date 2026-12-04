import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../src/App'
import { I18nProvider } from '../../src/i18n/I18n'

async function setup() {
  const user = userEvent.setup()
  render(
    <I18nProvider>
      <App />
    </I18nProvider>,
  )
  await user.click(screen.getByRole('button', { name: 'Entrer dans le couloir' }))
  return user
}
const dialog = () => screen.getByRole('dialog')
const title = () => within(dialog()).getByRole('heading', { level: 3 }).textContent
const ringed = () => Array.from(document.querySelectorAll<HTMLElement>('button.node.tour')).map((b) => b.dataset.id)

describe('tours', () => {
  it('offers Express, Ciel, Face cachée and Libre, with Libre active at the start', async () => {
    await setup()
    const group = screen.getByRole('group', { name: 'Parcours guidés avec Lune' })
    expect(within(group).getByRole('button', { name: 'Express (3 étapes)' })).toBeInTheDocument()
    expect(within(group).getByRole('button', { name: 'Ciel (3 étapes)' })).toBeInTheDocument()
    expect(within(group).getByRole('button', { name: 'Face cachée (12 étapes)' })).toBeInTheDocument()
    expect(within(group).getByRole('button', { name: 'Libre' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('starts on its first stop, rings its stops, and Next walks the stops in order', async () => {
    const user = await setup()
    await user.click(screen.getByRole('button', { name: 'Express (3 étapes)' }))
    expect(title()).toBe('2012 · CRISPR, les ciseaux moléculaires')
    expect(within(dialog()).getByText('Parcours Express : étape 1 sur 3')).toBeInTheDocument()
    expect(ringed()).toEqual(['crispr', 'dart', 'musee'])
    await user.click(within(dialog()).getByRole('button', { name: 'Étape suivante' }))
    expect(title()).toBe('2022 · DART dévie une lune d\'astéroïde')
    await user.click(within(dialog()).getByRole('button', { name: 'Étape suivante' }))
    expect(title()).toBe('2046 · Le musée lui-même')
  })

  it('ends at the last stop: no Next, an end line, and the tour is cleared on close', async () => {
    const user = await setup()
    await user.click(screen.getByRole('button', { name: 'Express (3 étapes)' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Étape suivante' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Étape suivante' }))
    expect(within(dialog()).queryByRole('button', { name: 'Étape suivante' })).not.toBeInTheDocument()
    expect(within(dialog()).getByText('Fin du parcours.')).toBeInTheDocument()
    await user.click(within(dialog()).getByRole('button', { name: 'Fermer' }))
    expect(ringed()).toEqual([])
    expect(screen.getByRole('button', { name: 'Libre' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Express (3 étapes)' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('runs the Ciel tour in year order', async () => {
    const user = await setup()
    await user.click(screen.getByRole('button', { name: 'Ciel (3 étapes)' }))
    const seen = [title()]
    await user.click(within(dialog()).getByRole('button', { name: 'Étape suivante' }))
    seen.push(title())
    await user.click(within(dialog()).getByRole('button', { name: 'Étape suivante' }))
    seen.push(title())
    expect(seen).toEqual(['2014 · Philae se pose sur une comète', '2015 · Les ondes gravitationnelles', '2022 · DART dévie une lune d\'astéroïde'])
  })

  it('never blocks other stops: a stop outside the tour opens, without Next, and the tour goes on', async () => {
    const user = await setup()
    await user.click(screen.getByRole('button', { name: 'Ciel (3 étapes)' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Fermer' }))
    await user.click(screen.getByRole('button', { name: /^2029 Les boulangeries/ }))
    expect(title()).toBe('2029 · Les boulangeries chauffantes')
    expect(within(dialog()).queryByRole('button', { name: 'Étape suivante' })).not.toBeInTheDocument()
    await user.click(within(dialog()).getByRole('button', { name: 'Fermer' }))
    expect(ringed()).toEqual(['philae', 'ligo', 'dart'])
    // a stop of the tour opened by hand still offers Next
    await user.click(screen.getByRole('button', { name: /^2015 Les ondes/ }))
    expect(within(dialog()).getByRole('button', { name: 'Étape suivante' })).toBeInTheDocument()
  })

  it('opens the hidden side first in the Face cachée tour, and not in the others', async () => {
    const user = await setup()
    await user.click(screen.getByRole('button', { name: 'Face cachée (12 étapes)' }))
    expect(screen.getByRole('region', { name: 'Face cachée' })).toHaveTextContent('revendiquent aussi une part du mérite')
    await user.click(within(dialog()).getByRole('button', { name: 'Étape suivante' }))
    expect(title()).toBe('2014 · Philae se pose sur une comète')
    expect(screen.getByRole('region', { name: 'Face cachée' })).toBeInTheDocument()
    await user.click(within(dialog()).getByRole('button', { name: 'Fermer' }))
    await user.click(screen.getByRole('button', { name: 'Express (3 étapes)' }))
    expect(screen.queryByRole('region', { name: 'Face cachée' })).not.toBeInTheDocument()
  })

  it('Libre clears the tour', async () => {
    const user = await setup()
    await user.click(screen.getByRole('button', { name: 'Ciel (3 étapes)' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Fermer' }))
    await user.click(screen.getByRole('button', { name: 'Libre' }))
    expect(ringed()).toEqual([])
  })

  it('walks all twelve stops of the Face cachée tour', async () => {
    const user = await setup()
    await user.click(screen.getByRole('button', { name: 'Face cachée (12 étapes)' }))
    let n = 1
    while (within(dialog()).queryByRole('button', { name: 'Étape suivante' })) {
      await user.click(within(dialog()).getByRole('button', { name: 'Étape suivante' }))
      n++
    }
    expect(n).toBe(12)
    expect(title()).toBe('2046 · Le musée lui-même')
  })
})
