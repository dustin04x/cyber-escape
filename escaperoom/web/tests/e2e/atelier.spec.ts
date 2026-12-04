import { expect, test } from '@playwright/test'

test('builds an invention, finds it in the notebook, and replays it from the link', async ({ browser }) => {
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.goto('./')
  await page.getByRole('button', { name: 'Entrer dans le couloir' }).click()
  await page.getByRole('button', { name: /^2032 Le parapluie/ }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'stocke' }).click()
  await dialog.getByRole('button', { name: 'arrose' }).click()

  await dialog.getByLabel('Matière').selectOption({ label: 'cuivre' })
  await dialog.getByLabel('Geste').selectOption({ label: 'chanter' })
  await dialog.getByLabel('Besoin').selectOption({ label: 'éclairer' })
  await dialog.getByRole('button', { name: 'Fabriquer' }).click()
  await expect(dialog.locator('.ares')).toContainText('Machine à chanter en cuivre pour éclairer.')
  await expect(dialog.locator('.ares svg')).toBeVisible()
  await page.keyboard.press('Escape')

  await expect(page.locator('.sheet')).toContainText('Machine à chanter en cuivre pour éclairer')
  await expect(page.locator('.sheet code')).toHaveText('a0-221')
  await expect(page).toHaveURL(/#s=a0-221$/)

  const other = await browser.newContext()
  const page2 = await other.newPage()
  await page2.goto('./#s=a0-221')
  await expect(page2.locator('.sheet')).toContainText('Machine à chanter en cuivre pour éclairer')
  await expect(page2.locator('.sheet svg')).toBeVisible()
  await page2.getByRole('button', { name: 'EN, switch to English' }).click()
  await expect(page2.locator('.sheet')).toContainText('Copper singing machine for lighting')
  await context.close()
  await other.close()
})
