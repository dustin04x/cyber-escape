import { expect, test, type Page } from '@playwright/test'
import { openCard } from './helpers'

const inside = (page: Page, selector: string) =>
  page.evaluate((q) => {
    const r = document.querySelector(q)!.getBoundingClientRect()
    const game = document.querySelector('.game')!
    return {
      whole: r.left >= 0 && r.top >= 0 && r.right <= document.documentElement.clientWidth && r.bottom <= window.innerHeight,
      sideways: game.scrollWidth - game.clientWidth + document.documentElement.scrollWidth - document.documentElement.clientWidth,
      // The clipping box is as wide as the window.
      clip: game.getBoundingClientRect().width === document.documentElement.clientWidth,
    }
  }, selector)

for (const [width, height] of [[1920, 1080], [390, 844]] as const) {
  for (const side of [-1, 1]) {
    test(`at ${width} px a card pulled ${side < 0 ? 'left' : 'right'} stays whole, then fades away`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await openCard(page, 0)
      await page.waitForTimeout(450)
      const box = (await page.locator('.play').boundingBox())!
      await page.mouse.move(box.x + box.width / 2, box.y + 40)
      await page.mouse.down()
      await page.mouse.move(box.x + box.width / 2 + side * box.width * 0.45, box.y + 44, { steps: 8 })
      expect(await inside(page, '.play')).toEqual({ whole: true, sideways: 0, clip: true })
      await page.mouse.up()
      await expect(page.locator(side > 0 ? '.bloom' : '.crack')).toBeVisible()
      await page.waitForTimeout(400)
      expect(await inside(page, '.flight')).toEqual({ whole: true, sideways: 0, clip: true })
      const opacity = Number(await page.locator('.flight').evaluate((e) => getComputedStyle(e).opacity))
      expect(opacity).toBeGreaterThan(0)
      expect(opacity).toBeLessThan(1)
      await expect(page.locator('.flight')).toHaveCount(0)
    })
  }
}

test('a keyboard choice also sends the card off, and the result takes input meanwhile', async ({ page }) => {
  await openCard(page, 0)
  await page.locator('button[data-side="help"]').press('Enter')
  await expect(page.locator('.flight')).toHaveCount(1)
  await page.getByRole('button', { name: 'Carte suivante' }).click({ timeout: 500 })
  await expect(page.locator('.flight')).toHaveCount(0)
})

test('with calm motion the card only fades, briefly', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openCard(page, 0)
  await page.locator('button[data-side="help"]').click()
  const ghost = await page.evaluate(() => {
    const e = document.querySelector('.flight')!
    const s = getComputedStyle(e)
    return { name: s.animationName, duration: s.animationDuration, transform: s.transform }
  })
  expect(ghost).toEqual({ name: 'fade', duration: '0.2s', transform: 'none' })
  await expect(page.locator('.flight')).toHaveCount(0)
})

test('the pixel background loads from this site and changes with the result', async ({ page }) => {
  const art = () => page.evaluate(() => getComputedStyle(document.body, '::before').backgroundImage)
  await openCard(page, 0)
  expect(await art()).toContain('bg-paper.svg')
  await page.locator('button[data-side="harm"]').click()
  expect(await art()).toContain('bg-harm.svg')
  expect((await page.request.get('./bg-harm.svg')).ok()).toBe(true)
})
