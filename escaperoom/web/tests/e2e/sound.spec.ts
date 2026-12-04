import { expect, test, type Page } from '@playwright/test'

// Count audio contexts and oscillator starts, to prove nothing plays unless the visitor asks.
async function spyOnAudio(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __audio: { contexts: number; oscillators: number }; AudioContext: typeof AudioContext }
    w.__audio = { contexts: 0, oscillators: 0 }
    const Real = w.AudioContext
    w.AudioContext = class extends Real {
      constructor() {
        super()
        w.__audio.contexts++
      }
      createOscillator() {
        const osc = super.createOscillator()
        const start = osc.start.bind(osc)
        osc.start = (when?: number) => {
          w.__audio.oscillators++
          start(when)
        }
        return osc
      }
    }
  })
}
const audio = (page: Page) => page.evaluate(() => (window as unknown as { __audio: { contexts: number; oscillators: number } }).__audio)

test('plays nothing and creates no audio context by default, through a whole exhibit', async ({ page }) => {
  await spyOnAudio(page)
  await page.goto('./')
  await page.getByRole('button', { name: 'Entrer dans le couloir' }).click()
  await page.getByRole('button', { name: /^2022 DART/ }).click()
  const d = page.getByRole('dialog')
  await d.getByRole('button', { name: '3', exact: true }).click()
  await d.getByRole('button', { name: 'change' }).click()
  await d.getByRole('button', { name: 'Impact' }).click()
  await d.getByRole('button', { name: 'Garder dans mon carnet' }).click()
  await page.waitForTimeout(1500)
  expect(await audio(page)).toEqual({ contexts: 0, oscillators: 0 })
  await expect(d.getByRole('status', { name: 'Sous-titres des sons' })).toBeEmpty()
})

test('with sound on, every event is captioned and visible even above the modal dialog', async ({ page }) => {
  await spyOnAudio(page)
  await page.goto('./')
  await page.getByRole('button', { name: 'Son : non' }).click()
  await expect(page.getByRole('status', { name: 'Sous-titres des sons' })).toHaveText('[carillon aigu]')
  expect((await audio(page)).contexts).toBe(1)
  await page.getByRole('button', { name: 'Entrer dans le couloir' }).click()
  await page.getByRole('button', { name: /^2022 DART/ }).click()
  const d = page.getByRole('dialog')
  const cap = d.getByRole('status', { name: 'Sous-titres des sons' })
  await page.waitForTimeout(2400)
  await d.getByRole('button', { name: '3', exact: true }).click() // wrong, no caption
  await expect(cap).toBeEmpty()
  await d.getByRole('button', { name: 'change' }).click()
  await expect(cap).toHaveText('[carillon aigu]')
  await expect(cap).toBeVisible()
  await d.getByRole('button', { name: 'Impact' }).click()
  await expect(cap).toHaveText('[choc sourd]')
  await expect(cap).toBeVisible()
  expect((await audio(page)).oscillators).toBeGreaterThan(3)
  expect((await audio(page)).contexts).toBe(1)
})
