import { expect, test } from '@playwright/test'

test('plays one exhibit with the keyboard only, closes with Escape and returns focus to the stop', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Entrer dans le couloir' }).click()
  await page.keyboard.press('Tab') // first stop
  await page.keyboard.press('Tab') // Philae
  const stop = page.getByRole('button', { name: '2014 Philae se pose sur une comète RÉEL' })
  await expect(stop).toBeFocused()
  await page.keyboard.press('Enter')

  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Garder dans mon carnet' })).toBeDisabled()

  // First option is focused after Tab from the dialog start. Pick by name with the keyboard.
  await dialog.getByRole('button', { name: 'pizza' }).focus()
  await page.keyboard.press('Enter') // wrong on purpose
  await expect(dialog.getByRole('status').filter({ hasText: 'Faux souvenir' })).toContainText('Faux souvenir : « pizza ». En vrai : « comète ».')
  await expect(dialog.getByRole('button', { name: 'vide' })).toBeFocused()
  await page.keyboard.press('Enter') // vide, right
  await expect(dialog.getByRole('button', { name: 'Garder dans mon carnet' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(dialog.getByRole('button', { name: 'Gardé dans le carnet' })).toBeDisabled()

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(stop).toBeFocused()
  await expect(stop).toHaveClass(/kept/)
})

test('keeps focus out of the corridor while the dialog is open', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Entrer dans le couloir' }).click()
  await page.getByRole('button', { name: /^2012 CRISPR/ }).click()
  const dialog = page.getByRole('dialog')
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab')
    // The page behind is inert. Focus is in the dialog or, at the end of the cycle, leaves to the browser (body).
    const where = await page.evaluate(() =>
      document.activeElement === document.body ? 'body' : document.activeElement?.closest('dialog') ? 'dialog' : 'page',
    )
    expect(where).not.toBe('page')
  }
  await expect(dialog).toBeVisible()
})

test('opens a stop with a mouse click even when the click lights it and moves the lamp', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Entrer dans le couloir' }).click()
  await page.getByRole('button', { name: /^2022 DART/ }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /^2046 Le musée/ }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
})
