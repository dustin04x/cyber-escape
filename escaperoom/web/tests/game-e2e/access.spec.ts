// Automated checks only. They find some problems, not all. No screen reader pass was done.
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { cards, openCard } from './helpers'

async function scan(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(
    results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`),
    label,
  ).toEqual([])
}

for (const lang of ['fr', 'en'] as const) {
  test(`axe finds nothing on the start, card, results and ending screens (${lang})`, async ({ page }) => {
    // Calm motion so no scan reads a half-faded screen.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('./')
    if (lang === 'en') await page.getByRole('button', { name: 'English' }).click()
    await page.waitForTimeout(200)
    await scan(page, 'start')
    const visit = async (hash: string) => {
      await page.evaluate((h) => (window.location.hash = h), hash)
      await page.waitForTimeout(250)
    }
    await visit(`#/year/${cards[0]!.year}`)
    await scan(page, 'card')
    await page.locator('button[data-side="help"]').click()
    await page.waitForTimeout(250)
    await scan(page, 'helpful')
    await visit(`#/year/${cards[1]!.year}`)
    await page.locator('button[data-side="harm"]').click()
    await page.waitForTimeout(250)
    await scan(page, 'harmful, closed')
    for (let i = 0; i < cards[1]!.fr.harmful.moments.length; i++) await page.locator('.who').click()
    await scan(page, 'harmful, open')
    await page.locator('.safeguards button').first().click()
    await scan(page, 'repaired')
    await visit('#/2046')
    await scan(page, 'ending')
  })
}

test('with reduced motion nothing moves, and the same information is there', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openCard(page, 0)
  await page.locator('button[data-side="help"]').click()
  await expect(page.locator('.game')).toHaveClass(/calm/)
  const moving = await page.evaluate(() =>
    document.getAnimations().filter((a) => (a as CSSAnimation).animationName !== 'fade').length,
  )
  expect(moving).toBe(0)
  await expect(page.locator('.prediction')).toBeVisible()
})

test('at 320 x 568 with easy reading, the choices stay on screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await openCard(page, 0)
  await page.getByRole('button', { name: 'Réglages' }).click()
  await page.getByRole('button', { name: 'Lecture facile' }).click()
  await page.getByRole('button', { name: 'Réglages' }).click()
  for (const side of ['help', 'harm']) await expect(page.locator(`button[data-side="${side}"]`)).toBeInViewport({ ratio: 1 })
})

test('a saved game survives a reload', async ({ page }) => {
  await openCard(page, 0)
  await page.locator('button[data-side="help"]').click()
  await page.reload()
  await expect(page.locator('.bloom')).toBeVisible()
  await page.goto('./#/')
  await expect(page.getByRole('button', { name: 'Reprendre' })).toBeVisible()
})

test('in phone landscape the card keeps room and the choices stay on screen', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await openCard(page, 0)
  expect((await page.locator('.play').boundingBox())!.height).toBeGreaterThan(150)
  for (const side of ['help', 'harm']) await expect(page.locator(`button[data-side="${side}"]`)).toBeInViewport({ ratio: 1 })
})

test('with text at 200 % nothing spills sideways and both choices stay on screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openCard(page, 0)
  await page.evaluate(() => (document.documentElement.style.fontSize = '32px'))
  const spills = await page.evaluate(() =>
    ['.game', '.gname', '.chunky'].flatMap((q) => [...document.querySelectorAll(q)].filter((e) => e.scrollWidth > e.clientWidth + 1).map(() => q)),
  )
  expect(spills).toEqual([])
  for (const side of ['help', 'harm']) await expect(page.locator(`button[data-side="${side}"]`)).toBeInViewport({ ratio: 1 })
})
