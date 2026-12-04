import { expect, test } from '@playwright/test'
import { cards, content, openCard } from './helpers'

test('the two paths differ in layout and steps', async ({ page }) => {
  await openCard(page, 0)
  await page.locator('button[data-side="help"]').click()
  await expect(page.locator('.bloom h1')).toBeFocused()
  await expect(page.locator('.bloom .moments li')).toHaveCount(cards[0]!.fr.helpful.moments.length)
  await expect(page.getByText('Scénario imaginé, pas un fait')).toBeVisible()

  await openCard(page, 1)
  await page.locator('button[data-side="harm"]').click()
  await expect(page.locator('.crack h1')).toBeFocused()
  await expect(page.locator('.crack .half')).toHaveCount(2)
  await expect(page.getByText('Scénario imaginé, pas un fait')).toBeVisible()
  for (let i = 0; i < cards[1]!.fr.harmful.moments.length; i++) {
    await expect(page.locator('.crack .moments li')).toHaveCount(i)
    await page.getByRole('button', { name: 'Qui est touché ?' }).press('Enter')
  }
  await expect(page.locator('.prediction')).toBeFocused()
  await page.getByRole('button', { name: content.safeguards[0]!.fr }).press('Enter')
  await expect(page.locator('.verdict')).toBeFocused()
  await expect(page.locator('.patch')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Carte suivante' })).toBeInViewport({ ratio: 1 })
})

test('the ending shows the headline, one tile per card, and asks before erasing', async ({ page }) => {
  await openCard(page, 0)
  await page.locator('button[data-side="help"]').click()
  await page.getByRole('link', { name: 'Mon 2046' }).click()
  await expect(page.locator('.ending h1')).toBeFocused()
  await expect(page.locator('.tile')).toHaveCount(cards.length)
  await expect(page.locator('.planet')).toBeVisible()
  await page.getByRole('button', { name: 'Rejouer' }).click()
  await page.getByRole('button', { name: 'Confirmer : tout effacer' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Chaque succès a deux faces.')
})
