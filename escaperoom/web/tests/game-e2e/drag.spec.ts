import { expect, test, type Page } from '@playwright/test'
import { cards, openCard } from './helpers'

async function drag(page: Page, share: number) {
  const box = (await page.locator('.play').boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + 40
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + box.width * share, y + 4, { steps: 8 })
}

test('a short drag previews and springs back; past the threshold it commits', async ({ page }) => {
  await openCard(page, 0)
  await drag(page, 0.15)
  await expect(page.locator('.bar .ghost').first()).toBeAttached()
  await page.mouse.up()
  await expect(page.locator('.play')).toBeVisible()
  await expect(page.locator('.bar .ghost')).toHaveCount(0)
  await expect(page.locator('.play')).toHaveCSS('transform', 'none')
  await drag(page, 0.4)
  await page.mouse.up()
  await expect(page.locator('.bloom')).toBeVisible()
  await openCard(page, 1)
  await drag(page, -0.4)
  await page.mouse.up()
  await expect(page.locator('.crack')).toBeVisible()
})

test('on touch, a vertical swipe scrolls the card and a sideways swipe chooses', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true })
  const page = await context.newPage()
  await openCard(page, 0)
  // Make sure the card overflows whatever the length of the shipped text.
  await page.locator('.play').evaluate((card) => card.insertAdjacentHTML('beforeend', '<div style="height:600px"></div>'))
  const cdp = await context.newCDPSession(page)
  const swipe = async (dx: number, dy: number) => {
    const box = (await page.locator('.play').boundingBox())!
    const x = Math.round(box.x + box.width / 2)
    const y = Math.round(box.y + box.height - 30)
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', step: number) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x + (dx * step) / 10, y: y + (dy * step) / 10 }] })
    await send('touchStart', 0)
    for (let step = 1; step <= 10; step++) {
      await send('touchMove', step)
      await page.waitForTimeout(20)
    }
    await send('touchEnd', 10)
  }
  await swipe(0, -100)
  await expect.poll(() => page.locator('.play').evaluate((e) => e.scrollTop)).toBeGreaterThan(0)
  await expect(page.locator('.play')).toHaveAttribute('data-card', cards[0]!.id)
  await swipe(140, 0)
  await expect(page.locator('.bloom')).toBeVisible()
  await context.close()
})
