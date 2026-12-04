import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../src/App'
import { I18nProvider } from '../../src/i18n/I18n'

async function open(name: string) {
  const user = userEvent.setup()
  render(
    <I18nProvider>
      <App />
    </I18nProvider>,
  )
  await user.click(screen.getByRole('button', { name: 'Entrer dans le couloir' }))
  await user.click(screen.getByRole('button', { name }))
  return user
}
const dialog = () => screen.getByRole('dialog')
const message = () => within(dialog()).getAllByRole('status').find((s) => !s.classList.contains('cap'))!
const PHILAE = '2014 Philae se pose sur une comète RÉEL'

describe('exhibit recall', () => {
  it('opens the stop as a labelled dialog with the plaque in the current language', async () => {
    const user = await open(PHILAE)
    expect(dialog()).toHaveAccessibleName('2014 · Philae se pose sur une comète')
    expect(dialog()).toHaveTextContent('Le 12 novembre 2014, Philae devient le premier atterrisseur posé sur une')
    expect(within(dialog()).getByText('RÉEL')).toBeInTheDocument()
    await user.click(within(dialog()).getByRole('button', { name: 'Fermer' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'EN, switch to English' }))
    await user.click(screen.getByRole('button', { name: '2014 Philae lands on a comet REAL' }))
    expect(dialog()).toHaveTextContent('On 12 November 2014, Philae became the first lander')
  })

  it('has the whole plaque text in the DOM before any gap is solved, with the gaps named', async () => {
    await open(PHILAE)
    const text = dialog().querySelector('.plaque')!.textContent!
    expect(text).toContain('Il rebondit deux fois avant de s\'immobiliser, puis sa batterie se')
    expect(text).toContain('[mot manquant 1]')
    expect(text).toContain('[mot manquant 2]')
    expect(text).toContain('en quelques jours.')
  })

  it('fills the gap with the right word and says it comes back', async () => {
    const user = await open(PHILAE)
    await user.click(within(dialog()).getByRole('button', { name: 'comète' }))
    expect(dialog().querySelector('.gap.done')).toHaveTextContent('comète')
    expect(message()).toHaveTextContent('Ça me revient !')
  })

  it('fills the gap with the wrong word too, shows the truth, and records a false memory', async () => {
    const user = await open(PHILAE)
    await user.click(within(dialog()).getByRole('button', { name: 'pizza' }))
    expect(dialog().querySelector('.gap.done')).toHaveTextContent('comète')
    expect(message()).toHaveTextContent('Faux souvenir : « pizza ». En vrai : « comète ».')
  })

  it('enables Keep only after the last gap, and keeping marks the stop', async () => {
    const user = await open(PHILAE)
    const keep = () => within(dialog()).getByRole('button', { name: 'Garder dans mon carnet' })
    expect(keep()).toBeDisabled()
    await user.click(within(dialog()).getByRole('button', { name: 'comète' }))
    expect(keep()).toBeDisabled()
    await user.click(within(dialog()).getByRole('button', { name: 'tricote' }))
    expect(keep()).toBeEnabled()
    expect(keep()).toHaveFocus()
    await user.click(keep())
    expect(within(dialog()).getByRole('button', { name: 'Gardé dans le carnet' })).toBeDisabled()
    await user.click(within(dialog()).getByRole('button', { name: 'Fermer' }))
    const stop = screen.getByRole('button', { name: /^2014 Philae.*Gardé$/ })
    expect(stop).toHaveClass('kept')
  })

  it('moves focus to the next options after an answer', async () => {
    const user = await open(PHILAE)
    await user.click(within(dialog()).getByRole('button', { name: 'comète' }))
    expect(document.activeElement).toBe(within(dialog()).getAllByRole('button', { name: /vide|tricote|marie/ })[0])
  })

  it('flips the moon to show the hidden side and flips back', async () => {
    const user = await open(PHILAE)
    expect(screen.queryByRole('region', { name: 'Face cachée' })).not.toBeInTheDocument()
    await user.click(within(dialog()).getByRole('button', { name: 'Retourner la lune (face cachée)' }))
    expect(screen.getByRole('region', { name: 'Face cachée' })).toHaveTextContent('Les harpons censés l\'ancrer ne se sont pas déclenchés.')
    await user.click(within(dialog()).getByRole('button', { name: 'Revenir à la face lumineuse' }))
    expect(screen.queryByRole('region', { name: 'Face cachée' })).not.toBeInTheDocument()
  })

  it('shows the full FICTION badge on a fiction exhibit and no sources', async () => {
    await open('2029 Les boulangeries chauffantes FICTION')
    expect(within(dialog()).getByText("FICTION, imaginé pour la Nuit de l'Info 2026")).toBeInTheDocument()
    expect(within(dialog()).queryByText(/Sources/)).not.toBeInTheDocument()
  })

  it('lists sources for a real exhibit once the gaps are filled', async () => {
    const user = await open(PHILAE)
    expect(within(dialog()).queryByText(/Sources/)).not.toBeInTheDocument()
    await user.click(within(dialog()).getByRole('button', { name: 'comète' }))
    await user.click(within(dialog()).getByRole('button', { name: 'vide' }))
    expect(within(dialog()).getByText(/Sources/)).toBeInTheDocument()
    expect(within(dialog()).getAllByRole('link').length).toBeGreaterThanOrEqual(1)
  })

  it('keeps the answers when the dialog is reopened', async () => {
    const user = await open(PHILAE)
    await user.click(within(dialog()).getByRole('button', { name: 'comète' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Fermer' }))
    await user.click(screen.getByRole('button', { name: PHILAE }))
    expect(dialog().querySelector('.gap.done')).toHaveTextContent('comète')
  })
})
