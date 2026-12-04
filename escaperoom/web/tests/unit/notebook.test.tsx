import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../src/App'
import { I18nProvider } from '../../src/i18n/I18n'

function setup() {
  return render(
    <I18nProvider>
      <App />
    </I18nProvider>,
  )
}
const dialog = () => screen.getByRole('dialog')
const code = () => document.querySelector('.sheet code')!.textContent

async function playPhilae(user: ReturnType<typeof userEvent.setup>, wrongFirst = false) {
  await user.click(screen.getByRole('button', { name: /^2014 Philae/ }))
  await user.click(within(dialog()).getByRole('button', { name: wrongFirst ? 'pizza' : 'comète' }))
  await user.click(within(dialog()).getByRole('button', { name: 'vide' }))
  await user.click(within(dialog()).getByRole('button', { name: 'Garder dans mon carnet' }))
  await user.click(within(dialog()).getByRole('button', { name: 'Fermer' }))
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('notebook', () => {
  it('starts empty and changes its code when a stop is kept', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(screen.getByRole('button', { name: 'Entrer dans le couloir' }))
    expect(screen.getByText('Aucun souvenir gardé pour l\'instant.')).toBeInTheDocument()
    expect(code()).toBe('a0-x')
    await playPhilae(user)
    expect(code()).toBe('a2-x')
    expect(window.location.hash).toBe('#s=a2-x')
    expect(screen.getByText('1 souvenir(s) gardé(s) sur 12.')).toBeInTheDocument()
  })

  it('lists the kept exhibit with REAL, and the false memory with the truth', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(screen.getByRole('button', { name: 'Entrer dans le couloir' }))
    await playPhilae(user, true)
    const sheet = document.querySelector('.sheet')!
    expect(sheet).toHaveTextContent('2014 · Philae se pose sur une comète')
    expect(sheet).toHaveTextContent('RÉEL')
    expect(sheet).toHaveTextContent('2014, Philae se pose sur une comète : « pizza » (en vrai : « comète »)')
  })

  it('writes the notebook in English and keeps the same code', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(screen.getByRole('button', { name: 'Entrer dans le couloir' }))
    await playPhilae(user)
    await user.click(screen.getByRole('button', { name: 'EN, switch to English' }))
    expect(screen.getByRole('heading', { name: 'Visit notebook' })).toBeInTheDocument()
    expect(document.querySelector('.sheet')).toHaveTextContent('2014 · Philae lands on a comet')
    expect(code()).toBe('a2-x')
  })

  it('restores the same kept stops and invention from a URL code, skipping the intro', () => {
    window.history.replaceState(null, '', '/#s=a2-120')
    setup()
    expect(screen.queryByRole('button', { name: 'Entrer dans le couloir' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^2014 Philae.*Gardé$/ })).toHaveClass('kept')
    expect(document.querySelectorAll('button.node.kept')).toHaveLength(1)
    expect(code()).toBe('a2-120')
    expect(screen.getByText('Visite rejouée depuis un code.')).toBeInTheDocument()
    expect(document.activeElement).toBe(document.getElementById('carnet-title'))
  })

  it('shows a restored stop as complete when it is reopened', async () => {
    window.history.replaceState(null, '', '/#s=a2-x')
    setup()
    await userEvent.setup().click(screen.getByRole('button', { name: /^2014 Philae/ }))
    expect(dialog().querySelectorAll('.gap.done')).toHaveLength(2)
    expect(within(dialog()).getByRole('button', { name: 'Gardé dans le carnet' })).toBeDisabled()
  })

  it.each(['#s=zzzz-x', '#s=', '#s=a1-9', '#nonsense'])('ignores the malformed fragment %s and starts normally', async (hash) => {
    window.history.replaceState(null, '', `/${hash}`)
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    setup()
    expect(screen.getByRole('button', { name: 'Entrer dans le couloir' })).toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Entrer dans le couloir' }))
    expect(document.querySelectorAll('button.node.kept')).toHaveLength(0)
    expect(code()).toBe('a0-x')
    expect(errors).not.toHaveBeenCalled()
    errors.mockRestore()
  })

  it('copies a link that carries the code', async () => {
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined)
    setup()
    await user.click(screen.getByRole('button', { name: 'Entrer dans le couloir' }))
    await playPhilae(user)
    await user.click(screen.getByRole('button', { name: 'Copier le lien du carnet' }))
    expect(writeText).toHaveBeenCalledOnce()
    expect(writeText.mock.calls[0]![0]).toMatch(/#s=a2-x$/)
    expect(await screen.findByText('Lien copié.')).toBeInTheDocument()
  })

  it('says so when the link cannot be copied', async () => {
    const user = userEvent.setup()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))
    setup()
    await user.click(screen.getByRole('button', { name: 'Entrer dans le couloir' }))
    await user.click(screen.getByRole('button', { name: 'Copier le lien du carnet' }))
    expect(await screen.findByText(/Copie impossible ici/)).toBeInTheDocument()
  })

  it('prints through the browser and states that nothing leaves the device', async () => {
    const print = vi.fn()
    vi.stubGlobal('print', print)
    const user = userEvent.setup()
    setup()
    await user.click(screen.getByRole('button', { name: 'Entrer dans le couloir' }))
    await user.click(screen.getByRole('button', { name: 'Imprimer ou enregistrer en PDF' }))
    expect(print).toHaveBeenCalledOnce()
    expect(screen.getByText(/Rien ne quitte votre appareil/)).toBeInTheDocument()
  })

  it('keeping the last exhibit closes it and moves focus to the notebook', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(screen.getByRole('button', { name: 'Entrer dans le couloir' }))
    await user.click(screen.getByRole('button', { name: /^2046 Le musée/ }))
    await user.click(within(dialog()).getByRole('button', { name: 'réunis' }))
    await user.click(within(dialog()).getByRole('button', { name: 'construire' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Garder dans mon carnet' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(document.activeElement).toBe(document.getElementById('carnet-title'))
  })
})
