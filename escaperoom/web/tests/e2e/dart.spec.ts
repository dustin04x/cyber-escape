import { expect, test } from '@playwright/test'

test('plays DART with the keyboard only: reach the slider, aim, fire, hear the result', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Entrer dans le couloir' }).click()
  await page.getByRole('button', { name: /^2022 DART/ }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: '33', exact: true }).click()
  await dialog.getByRole('button', { name: 'change' }).click()
  const slider = dialog.getByRole('slider', { name: 'Visée' })
  await expect(slider).toBeVisible()
  await slider.focus()
  await expect(slider).toBeFocused()
  // Bring the aim to the target with the keyboard (the wind starts it within 15 points).
  await slider.press('Home')
  for (let i = 0; i < 50; i++) await page.keyboard.press('ArrowRight')
  await expect(slider).toHaveValue('50')
  await page.keyboard.press('Tab')
  await expect(dialog.getByRole('button', { name: 'Impact' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(dialog.getByRole('status').filter({ hasText: 'La vraie mission' })).toHaveText(/raccourcie de 33 minutes/)
  // far away gives fewer
  await slider.press('Home')
  await dialog.getByRole('button', { name: 'Impact' }).click()
  const far = Number(/de (\d+) minutes/.exec((await dialog.locator('.dres').textContent())!)![1])
  expect(far).toBeLessThan(33)
})
