import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToStaticMarkup } from 'react-dom/server'
import { App } from '../../src/App'
import { decode, encode } from '../../src/code'
import { InventionPlaque } from '../../src/components/InventionPlaque'
import { I18nProvider } from '../../src/i18n/I18n'
import { ALL_INVENTIONS, inventionCaption, inventionName, isInvention } from '../../src/machines/atelier'

const svgOf = (inv: (typeof ALL_INVENTIONS)[number], lang: 'fr' | 'en') =>
  renderToStaticMarkup(
    <I18nProvider initial={lang}>
      <InventionPlaque invention={inv} />
    </I18nProvider>,
  )

describe('atelier data', () => {
  it('has 27 combinations', () => {
    expect(ALL_INVENTIONS).toHaveLength(27)
    expect(new Set(ALL_INVENTIONS.map((i) => i.join(''))).size).toBe(27)
  })

  it('gives every combination a distinct, non-empty name in both languages', () => {
    for (const lang of ['fr', 'en'] as const) {
      const names = ALL_INVENTIONS.map((i) => inventionName(lang, i))
      expect(new Set(names).size).toBe(27)
      for (const n of names) expect(n.trim()).not.toBe('')
    }
  })

  it('follows the name pattern of each language', () => {
    expect(inventionName('fr', [0, 0, 0])).toBe('Machine à plier en algue pour arroser')
    expect(inventionName('fr', [2, 2, 2])).toBe('Machine à chanter en cuivre pour réparer')
    expect(inventionName('en', [0, 0, 0])).toBe('Seaweed folding machine for watering')
    expect(inventionName('en', [1, 1, 1])).toBe('Paper shaking machine for lighting')
    for (const i of ALL_INVENTIONS) {
      expect(inventionName('fr', i)).toMatch(/^Machine à \S+ en \S+ pour \S+$/)
      expect(inventionName('en', i)).toMatch(/^\S+ \S+ machine for \S+$/)
    }
  })

  it('has one caption per need, in both languages', () => {
    expect(inventionCaption('fr', [0, 0, 0])).toBe('Elle arrose les jardins partagés du quartier.')
    expect(inventionCaption('en', [2, 0, 2])).toBe('It restores what the neighbourhood was about to throw away.')
  })

  it('draws a different SVG for each of the 27 combinations', () => {
    const drawn = ALL_INVENTIONS.map((i) => svgOf(i, 'fr'))
    expect(new Set(drawn).size).toBe(27)
    for (const s of drawn) expect(s).toContain('<svg')
  })

  it('labels each plaque with its name and the word FICTION, in the page language', () => {
    expect(svgOf([1, 2, 0], 'en')).toContain('aria-label="Paper singing machine for watering, FICTION"')
    expect(svgOf([1, 2, 0], 'fr')).toContain('aria-label="Machine à chanter en papier pour arroser, FICTION"')
  })

  it('accepts only three indexes from 0 to 2', () => {
    expect(isInvention([0, 1, 2])).toBe(true)
    expect(isInvention([0, 1])).toBe(false)
    expect(isInvention([0, 1, 3])).toBe(false)
    expect(isInvention([0, -1, 2])).toBe(false)
    expect(isInvention([0, 1.5, 2])).toBe(false)
  })

  it('round-trips every invention through the notebook code', () => {
    for (const inv of ALL_INVENTIONS) expect(decode(encode({ kept: [], invention: inv }))?.invention).toEqual(inv)
  })
})

async function openAtelier(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Entrer dans le couloir' }))
  await user.click(screen.getByRole('button', { name: /^2032 Le parapluie/ }))
  const dialog = screen.getByRole('dialog')
  await user.click(within(dialog).getByRole('button', { name: 'stocke' }))
  await user.click(within(dialog).getByRole('button', { name: 'arrose' }))
  return dialog
}

describe('atelier in its exhibit', () => {
  it('appears after the gaps, builds a named invention with a plaque, and adds it to the notebook and the code', async () => {
    const user = userEvent.setup()
    render(
      <I18nProvider>
        <App />
      </I18nProvider>,
    )
    const dialog = await openAtelier(user)
    expect(within(dialog).getByLabelText('Matière')).toBeInTheDocument()
    fireEvent.change(within(dialog).getByLabelText('Matière'), { target: { value: '2' } })
    fireEvent.change(within(dialog).getByLabelText('Geste'), { target: { value: '1' } })
    fireEvent.change(within(dialog).getByLabelText('Besoin'), { target: { value: '0' } })
    await user.click(within(dialog).getByRole('button', { name: 'Fabriquer' }))
    const status = within(dialog).getAllByRole('status').find((s) => s.classList.contains('ares'))!
    expect(status).toHaveTextContent('Machine à secouer en cuivre pour arroser.')
    expect(status).toHaveTextContent('Elle arrose les jardins partagés du quartier.')
    expect(status).toHaveTextContent("FICTION, imaginé pour la Nuit de l'Info 2026")
    expect(status.querySelector('svg')).toBeInTheDocument()
    expect(document.querySelector('.sheet')).toHaveTextContent('Machine à secouer en cuivre pour arroser')
    expect(document.querySelector('.sheet code')).toHaveTextContent('a0-210')
    expect(window.location.hash).toBe('#s=a0-210')
  })

  it('writes the invention in English when the language changes', async () => {
    const user = userEvent.setup()
    render(
      <I18nProvider>
        <App />
      </I18nProvider>,
    )
    const dialog = await openAtelier(user)
    await user.click(within(dialog).getByRole('button', { name: 'Fabriquer' }))
    await user.click(screen.getByRole('button', { name: 'EN, switch to English' }))
    expect(document.querySelector('.sheet')).toHaveTextContent('Seaweed folding machine for watering')
  })

  it('survives a replay from the code', async () => {
    window.history.replaceState(null, '', '/#s=a0-212')
    render(
      <I18nProvider>
        <App />
      </I18nProvider>,
    )
    expect(document.querySelector('.sheet')).toHaveTextContent('Machine à secouer en cuivre pour réparer')
    await userEvent.setup().click(screen.getByRole('button', { name: /^2032 Le parapluie/ }))
    const dialog = screen.getByRole('dialog')
    // A replayed visit has no kept stop here, so the gaps are still to fill. Then the saved choice is preselected.
    await userEvent.setup().click(within(dialog).getByRole('button', { name: 'stocke' }))
    await userEvent.setup().click(within(dialog).getByRole('button', { name: 'arrose' }))
    expect(within(dialog).getByLabelText('Matière')).toHaveValue('2')
    expect(within(dialog).getByLabelText('Besoin')).toHaveValue('2')
  })
})
