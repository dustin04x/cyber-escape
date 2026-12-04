import { expect, test } from '@playwright/test'
import { cards, openCard } from './helpers'

test('only same-origin GET requests, no console error, and language switches', async ({ page }) => {
  const requests: string[] = []
  const errors: string[] = []
  page.on('request', (r) => requests.push(`${r.method()} ${r.url()}`))
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto('./')
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await page.getByRole('button', { name: /^Play all/ }).click()
  await expect(page.locator('.play h1')).toHaveText(cards[0]!.en.title)
  expect(errors).toEqual([])
  expect(requests.every((r) => r.startsWith('GET http://127.0.0.1:4173/'))).toBe(true)
})

test('every card can be chosen with the keyboard, and arrows alone never commit', async ({ page }) => {
  await openCard(page)
  for (const [i, card] of cards.entries()) {
    await expect(page.locator('.play h1')).toHaveText(card.fr.title)
    const side = i % 2 === 0 ? 'ArrowRight' : 'ArrowLeft'
    await page.keyboard.press(side)
    await expect(page.locator(`button[data-side="${side === 'ArrowRight' ? 'help' : 'harm'}"]`)).toBeFocused()
    await expect(page.locator('.play')).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(page.locator('.play')).toHaveCount(0)
    await page.getByRole('button', { name: /Carte suivante|Voir mon 2046/ }).press('Enter')
  }
  await expect(page).toHaveURL(/#\/2046$/)
})

test('at 320 x 568 both choices stay inside the viewport on every card, in both languages', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  for (const lang of ['fr', 'en']) {
    await openCard(page)
    if (lang === 'en') {
      await page.getByRole('button', { name: 'Réglages' }).click()
      await page.getByRole('button', { name: 'English' }).click()
      await page.getByRole('button', { name: 'Settings' }).click()
    }
    for (const card of cards) {
      await page.evaluate((year) => (window.location.hash = `#/year/${year}`), card.year)
      await expect(page.locator('.play')).toHaveAttribute('data-card', card.id)
      for (const side of ['help', 'harm']) {
        await expect(page.locator(`button[data-side="${side}"]`), `${lang} ${card.year}`).toBeInViewport({ ratio: 1 })
      }
      expect(await page.evaluate(() => document.querySelector('.game')!.scrollTop)).toBe(0)
    }
  }
})
