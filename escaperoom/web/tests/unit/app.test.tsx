import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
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

describe('foundation app', () => {
  it('starts in French with the intro and one enter button', () => {
    setup()
    expect(document.documentElement.lang).toBe('fr')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Musée de la Dernière Minute')
    expect(screen.getByRole('button', { name: 'Entrer dans le couloir' })).toBeInTheDocument()
  })

  it('switches the page language, the title and the button language attribute', async () => {
    setup()
    const user = userEvent.setup()
    const toggle = screen.getByRole('button', { name: 'EN, switch to English' })
    expect(toggle).toHaveAttribute('lang', 'en')
    await user.click(toggle)
    expect(document.documentElement.lang).toBe('en')
    expect(document.title).toBe('The Last Minute Museum')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('The Last Minute Museum')
    const back = screen.getByRole('button', { name: 'FR, passer en français' })
    expect(back).toHaveAttribute('lang', 'fr')
    await user.click(back)
    expect(document.documentElement.lang).toBe('fr')
  })

  it('toggles Lire facilement and exposes the state', async () => {
    const { container } = setup()
    const user = userEvent.setup()
    const easy = screen.getByRole('button', { name: 'Lire facilement' })
    expect(easy).toHaveAttribute('aria-pressed', 'false')
    await user.click(easy)
    expect(easy).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('.app')).toHaveClass('easy')
  })

  it('keeps sound off by default', () => {
    setup()
    expect(screen.getByRole('button', { name: 'Son : non' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('enters the corridor', async () => {
    setup()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Entrer dans le couloir' }))
    expect(document.getElementById('hall')).toBeInTheDocument()
  })
})
