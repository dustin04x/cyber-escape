import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../src/App'
import { DartMachine } from '../../src/components/DartMachine'
import { I18nProvider, useI18n } from '../../src/i18n/I18n'

function LangSwitch() {
  const { setLang } = useI18n()
  return (
    <>
      <button type="button" onClick={() => setLang('en')}>
        to-en
      </button>
      <DartMachine rng={() => 0.5} />
    </>
  )
}

const wrap = (ui: React.ReactElement) => render(<I18nProvider>{ui}</I18nProvider>)

describe('DartMachine', () => {
  it('has a labelled slider reachable by Tab, with a spoken value', async () => {
    const user = userEvent.setup()
    wrap(<DartMachine rng={() => 0.5} />)
    await user.tab()
    const slider = screen.getByRole('slider', { name: 'Visée' })
    expect(slider).toHaveFocus()
    expect(slider).toHaveValue('50')
    // jsdom does not turn arrow keys into range changes. The real keyboard path is in the e2e test.
    fireEvent.change(slider, { target: { value: '52' } })
    expect(slider).toHaveValue('52')
    expect(slider).toHaveAttribute('aria-valuetext', 'Visée 52 sur 100, dans la zone verte')
    fireEvent.change(slider, { target: { value: '32' } })
    expect(slider).toHaveAttribute('aria-valuetext', 'Visée 32 sur 100, à gauche de la zone verte')
  })

  it('announces about 33 minutes when aimed at the target', async () => {
    const user = userEvent.setup()
    wrap(<DartMachine rng={() => 0.5} />)
    await user.click(screen.getByRole('button', { name: 'Impact' }))
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('Dans ce jeu, l\'orbite est raccourcie de 33 minutes. La vraie mission : environ 33.')
  })

  it('gives fewer minutes when aimed far away', async () => {
    const user = userEvent.setup()
    wrap(<DartMachine rng={() => 0} />) // wind pushes the aim to 35
    await user.click(screen.getByRole('button', { name: 'Impact' }))
    const minutes = Number(/de (\d+) minutes/.exec(screen.getByRole('status').textContent!)![1])
    expect(minutes).toBeLessThan(33)
    expect(minutes).toBeGreaterThan(0)
  })

  it('has an empty status before the impact and reports through the impact callback', async () => {
    const onImpact = vi.fn()
    const user = userEvent.setup()
    wrap(<DartMachine rng={() => 0.5} onImpact={onImpact} />)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    await user.click(screen.getByRole('button', { name: 'Impact' }))
    expect(onImpact).toHaveBeenCalledWith(33)
  })

  it('writes the machine in English', async () => {
    const user = userEvent.setup()
    wrap(<LangSwitch />)
    await user.click(screen.getByRole('button', { name: 'to-en' }))
    expect(screen.getByRole('slider', { name: 'Aim' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Impact' }))
    expect(screen.getByRole('status')).toHaveTextContent('The real mission: about 33.')
  })
})

describe('DART inside its exhibit', () => {
  it('appears only after both gaps are filled, then works', async () => {
    const user = userEvent.setup()
    render(
      <I18nProvider>
        <App />
      </I18nProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Entrer dans le couloir' }))
    await user.click(screen.getByRole('button', { name: /^2022 DART/ }))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).queryByRole('slider')).not.toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: '33' }))
    await user.click(within(dialog).getByRole('button', { name: 'change' }))
    expect(within(dialog).getByRole('slider', { name: 'Visée' })).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Impact' }))
    expect(within(dialog).getByText(/La vraie mission : environ 33\./)).toBeInTheDocument()
  })

  it('is not shown in other exhibits', async () => {
    const user = userEvent.setup()
    render(
      <I18nProvider>
        <App />
      </I18nProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Entrer dans le couloir' }))
    await user.click(screen.getByRole('button', { name: /^2014 Philae/ }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'comète' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'vide' }))
    expect(screen.queryByRole('slider', { name: 'Visée' })).not.toBeInTheDocument()
  })
})
