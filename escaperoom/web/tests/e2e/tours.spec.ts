import { expect, test } from '@playwright/test'

test('walks the Express tour with the keyboard and ends it at the last stop', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Entrer dans le couloir' }).click()
  const express = page.getByRole('button', { name: 'Express (3 étapes)' })
  await express.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('heading', { level: 3 })).toHaveText('2012 · CRISPR, les ciseaux moléculaires')
  await expect(page.locator('button.node.tour')).toHaveCount(3)

  await dialog.getByRole('button', { name: 'Étape suivante' }).focus()
  await page.keyboard.press('Enter')
  await expect(dialog.getByRole('heading', { level: 3 })).toHaveText("2022 · DART dévie une lune d'astéroïde")
  await dialog.getByRole('button', { name: 'Étape suivante' }).click()
  await expect(dialog.getByRole('heading', { level: 3 })).toHaveText('2046 · Le musée lui-même')
  await expect(dialog.getByRole('button', { name: 'Étape suivante' })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(page.locator('button.node.tour')).toHaveCount(0)
})

test('the Face cachée tour shows the hidden side first', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Entrer dans le couloir' }).click()
  await page.getByRole('button', { name: 'Face cachée (12 étapes)' }).click()
  await expect(page.getByRole('region', { name: 'Face cachée' })).toBeVisible()
})
