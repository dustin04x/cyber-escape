import { describe, expect, it } from 'vitest'
import { render, screen, within, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../src/App'
import { I18nProvider } from '../../src/i18n/I18n'
import { EXHIBITS } from '../../src/content/exhibits'

async function enter() {
  const user = userEvent.setup()
  render(
    <I18nProvider>
      <App />
    </I18nProvider>,
  )
  await user.click(screen.getByRole('button', { name: 'Entrer dans le couloir' }))
  return user
}

const stops = () => Array.from(document.querySelectorAll<HTMLButtonElement>('button.node'))

describe('corridor', () => {
  it('shows twelve stop buttons, each with a year, a title and RÉEL or FICTION', async () => {
    await enter()
    expect(stops()).toHaveLength(12)
    expect(screen.getByRole('button', { name: '2014 Philae se pose sur une comète RÉEL' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '2029 Les boulangeries chauffantes FICTION' })).toBeInTheDocument()
    for (const e of EXHIBITS) {
      const name = screen.getByRole('button', { name: new RegExp(`^${e.year} ${e.fr.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) }).textContent!
      expect(name).toContain(String(e.year))
      expect(name).toContain(e.kind === 'real' ? 'RÉEL' : 'FICTION')
    }
  })

  it('moves the slider between 2006 and 2046 and updates the output', async () => {
    await enter()
    const slider = screen.getByLabelText('Avancer dans le temps') as HTMLInputElement
    expect(slider).toHaveAttribute('min', '2006')
    expect(slider).toHaveAttribute('max', '2046')
    expect(document.querySelector('output')).toHaveTextContent('2006')
    fireEvent.change(slider, { target: { value: '2046' } })
    expect(document.querySelector('output')).toHaveTextContent('2046')
    fireEvent.change(slider, { target: { value: '2020' } })
    expect(document.querySelector('output')).toHaveTextContent('2020')
  })

  it('changes the sky colour with the year', async () => {
    await enter()
    const app = document.querySelector<HTMLElement>('.app')!
    const before = app.style.getPropertyValue('--sky1')
    fireEvent.change(screen.getByLabelText('Avancer dans le temps'), { target: { value: '2046' } })
    expect(app.style.getPropertyValue('--sky1')).not.toBe(before)
  })

  it('lights the stops near the lamp and dims the others', async () => {
    await enter()
    const lit = () => stops().filter((b) => b.classList.contains('lit')).map((b) => b.dataset.id)
    expect(lit()).toEqual([])
    fireEvent.change(screen.getByLabelText('Avancer dans le temps'), { target: { value: '2014' } })
    expect(lit()).toEqual(expect.arrayContaining(['crispr', 'philae', 'paris', 'ligo']))
    expect(lit()).not.toContain('musee')
  })

  it('reaches every stop with Tab and lights the focused one', async () => {
    const user = await enter()
    const slider = screen.getByLabelText('Avancer dans le temps')
    slider.focus()
    const seen: string[] = []
    for (let i = 0; i < 12; i++) {
      await user.tab()
      const el = document.activeElement as HTMLElement
      expect(el.classList.contains('node')).toBe(true)
      expect(el.classList.contains('lit')).toBe(true)
      seen.push(el.dataset.id!)
    }
    expect(seen).toEqual(EXHIBITS.map((e) => e.id))
    expect(document.querySelector('output')).toHaveTextContent('2046')
  })

  it('lists the same twelve in year order in the plain list view, with full text', async () => {
    const user = await enter()
    await user.click(screen.getByRole('button', { name: 'Voir la liste' }))
    const items = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(items).toHaveLength(12)
    const ids = items.map((i) => i.dataset.id)
    expect(ids).toEqual(EXHIBITS.map((e) => e.id))
    expect(items[0]).toHaveTextContent('2012 · CRISPR, les ciseaux moléculaires')
    expect(items[0]).toHaveTextContent('Ces ciseaux moléculaires ont reçu le prix Nobel de chimie en 2020.')
    expect(items[6]).toHaveTextContent('FICTION, imaginé pour la Nuit de l\'Info 2026')
    expect(stops()).toHaveLength(0)
  })

  it('writes the corridor in English when the language changes', async () => {
    const user = await enter()
    await user.click(screen.getByRole('button', { name: 'EN, switch to English' }))
    expect(screen.getByRole('button', { name: '2014 Philae lands on a comet REAL' })).toBeInTheDocument()
    expect(screen.getByLabelText('Walk through time')).toBeInTheDocument()
  })
})
