import { expect, test } from '@playwright/test'

test('makes only same-origin requests, and switches language', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (r) => requests.push(`${r.method()} ${r.url()}`))
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))

  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Musée de la Dernière Minute')
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')

  await page.getByRole('button', { name: 'EN, switch to English' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The Last Minute Museum')

  await page.getByRole('button', { name: 'Enter the corridor' }).click()
  await expect(page.locator('#hall')).toBeVisible()

  expect(errors).toEqual([])
  expect(requests.every((r) => r.startsWith('GET http://127.0.0.1:4173/'))).toBe(true)
})
