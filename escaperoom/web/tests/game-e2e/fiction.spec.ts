import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { cards } from './helpers'

test('any year opens from the start screen, and an imagined card says it is fiction', async ({ page }) => {
  const imagined = cards.find((c) => 'kind' in c && c.kind === 'imagined')
  test.skip(!imagined, 'the content file has no imagined card')
  await page.goto('./')
  await page.getByText('Aller à une année').click()
  await page.getByRole('link', { name: new RegExp(`^${imagined!.year}, .*imaginé`) }).click()
  await expect(page.locator('.play .ribbon')).toHaveText('Fiction : ce que nous imaginons')
  await expect(page.locator('.play')).not.toContainText("Ce qui s'est passé")
  await expect(page.locator('.sources')).toHaveCount(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  // Calm motion still fades screens in over 150 ms; a scan during the fade reads half-faded colours.
  await page.waitForTimeout(300)
  const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(scan.violations.map((v) => v.id)).toEqual([])
})
