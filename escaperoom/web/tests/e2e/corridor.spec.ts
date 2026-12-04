import { expect, test } from '@playwright/test'

test.describe('corridor', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('./')
    await page.getByRole('button', { name: 'Entrer dans le couloir' }).click()
  })

  test('puts focus on the year slider and moves the lamp with the arrow keys', async ({ page }) => {
    const slider = page.getByLabel('Avancer dans le temps')
    await expect(slider).toBeFocused()
    const lamp = page.locator('.lamp')
    const before = await lamp.boundingBox()
    for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowRight')
    await expect(page.locator('output')).toHaveText('2014')
    await expect(page.locator('.node.lit')).toHaveCount(4)
    const after = await lamp.boundingBox()
    // The lamp eases to its new place.
    await expect.poll(async () => (await lamp.boundingBox())!.x).toBeGreaterThan(before!.x)
    expect(after).not.toBeNull()
  })

  test('lights a stop that receives keyboard focus, and reaches all twelve with Tab', async ({ page }) => {
    await page.keyboard.press('Tab')
    await expect(page.locator('.node').first()).toBeFocused()
    await expect(page.locator('.node').first()).toHaveClass(/lit/)
    for (let i = 0; i < 11; i++) await page.keyboard.press('Tab')
    await expect(page.locator('.node').last()).toBeFocused()
    await expect(page.locator('output')).toHaveText('2046')
  })

  test('moves the lamp with the pointer', async ({ page }) => {
    const stage = page.locator('.stage')
    const box = (await stage.boundingBox())!
    await page.mouse.move(box.x + 700, box.y + 120)
    const year = Number(await page.locator('output').textContent())
    expect(year).toBeGreaterThan(2015)
    expect(year).toBeLessThan(2035)
  })
})

test('shows the list first on a phone and the corridor on request', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 800 } })
  const page = await context.newPage()
  await page.goto('./')
  await page.getByRole('button', { name: 'Entrer dans le couloir' }).click()
  await expect(page.getByRole('heading', { name: 'Les douze pièces, par année' })).toBeVisible()
  await expect(page.getByRole('listitem')).toHaveCount(12)
  await page.getByRole('button', { name: 'Voir le couloir' }).click()
  await expect(page.locator('.node')).toHaveCount(12)
  await context.close()
})
