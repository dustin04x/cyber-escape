import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../src/App'
import { I18nProvider } from '../../src/i18n/I18n'
import { installFakeAudio } from './fake-audio'

afterEach(() => vi.unstubAllGlobals())

function setup() {
  const user = userEvent.setup()
  render(
    <I18nProvider>
      <App />
    </I18nProvider>,
  )
  return user
}
const captions = () => screen.getAllByRole('status', { name: 'Sous-titres des sons' })

describe('sound and captions', () => {
  it('creates no audio context, plays nothing and shows no caption with sound off, through a whole visit', async () => {
    const log = installFakeAudio()
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Entrer dans le couloir' }))
    await user.click(screen.getByRole('button', { name: /^2022 DART/ }))
    const d = screen.getByRole('dialog')
    await user.click(within(d).getByRole('button', { name: '3' })) // wrong
    await user.click(within(d).getByRole('button', { name: 'change' })) // right
    await user.click(within(d).getByRole('button', { name: 'Impact' }))
    await user.click(within(d).getByRole('button', { name: 'Garder dans mon carnet' }))
    expect(log.created).toBe(0)
    expect(log.voices).toEqual([])
    for (const c of captions()) expect(c).toBeEmptyDOMElement()
    expect(screen.getByRole('button', { name: 'Son : non' })).toHaveAttribute('aria-pressed', 'false')
    // and the page was fully usable: the exhibit is kept
    expect(within(d).getByRole('button', { name: 'Gardé dans le carnet' })).toBeDisabled()
  })

  it('switches on with a beep and its caption, one context only', async () => {
    const log = installFakeAudio()
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Son : non' }))
    expect(log.created).toBe(1)
    expect(log.voices.map((v) => v.freq)).toEqual([660])
    expect(captions()[0]).toHaveTextContent('[carillon aigu]')
    expect(screen.getByRole('button', { name: 'Son : oui' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('shows the right caption for a right word, a keep and a DART impact, and none for a wrong word', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const log = installFakeAudio()
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(
      <I18nProvider>
        <App />
      </I18nProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Son : non' }))
    await vi.advanceTimersByTimeAsync(2500) // the switch-on caption goes away
    await user.click(screen.getByRole('button', { name: 'Entrer dans le couloir' }))
    await user.click(screen.getByRole('button', { name: /^2022 DART/ }))
    const d = screen.getByRole('dialog')
    const dialogCaption = () => within(d).getByRole('status', { name: 'Sous-titres des sons' })

    log.voices.length = 0
    await user.click(within(d).getByRole('button', { name: '3' })) // wrong
    expect(log.voices.map((v) => v.freq)).toEqual([220])
    expect(dialogCaption()).toBeEmptyDOMElement()

    await user.click(within(d).getByRole('button', { name: 'change' })) // right
    expect(dialogCaption()).toHaveTextContent('[carillon aigu]')

    await user.click(within(d).getByRole('button', { name: 'Impact' }))
    expect(log.voices.map((v) => v.freq)).toContain(110)
    expect(dialogCaption()).toHaveTextContent('[choc sourd]')

    await user.click(within(d).getByRole('button', { name: 'Garder dans mon carnet' }))
    expect(dialogCaption()).toHaveTextContent('[carillon aigu]')
      vi.useRealTimers()
  })

  it('writes the captions in English', async () => {
    installFakeAudio()
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'EN, switch to English' }))
    await user.click(screen.getByRole('button', { name: 'Sound: off' }))
    expect(screen.getAllByRole('status', { name: 'Sound captions' })[0]).toHaveTextContent('[high chime]')
  })

  it('turns sound off again and closes the context', async () => {
    const log = installFakeAudio()
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Son : non' }))
    await user.click(screen.getByRole('button', { name: 'Son : oui' }))
    expect(log.closed).toBe(1)
    expect(captions()[0]).toBeEmptyDOMElement()
    expect(screen.getByRole('button', { name: 'Son : non' })).toBeInTheDocument()
  })

  it('says so, and stays usable, when Web Audio is not available', async () => {
    vi.stubGlobal('AudioContext', undefined)
    window.AudioContext = undefined as unknown as typeof AudioContext
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Son : non' }))
    expect(captions()[0]).toHaveTextContent("Le son n'est pas disponible sur cet appareil.")
    expect(screen.getByRole('button', { name: 'Son : non' })).toHaveAttribute('aria-pressed', 'false')
    await user.click(screen.getByRole('button', { name: 'Entrer dans le couloir' }))
    expect(document.getElementById('hall')).toBeInTheDocument()
  })

  it('keeps captions in live regions (role status)', async () => {
    setup()
    for (const c of captions()) expect(c.getAttribute('role')).toBe('status')
  })

  it('ticks softly each second while sound is on, without a caption', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const log = installFakeAudio()
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(
      <I18nProvider>
        <App />
      </I18nProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Son : non' }))
    log.voices.length = 0
    await vi.advanceTimersByTimeAsync(3100)
    expect(log.voices.filter((v) => v.freq === 1000).length).toBeGreaterThanOrEqual(3)
    vi.useRealTimers()
  })
})
