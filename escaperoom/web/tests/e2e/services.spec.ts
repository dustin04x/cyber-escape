import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// The new screens with no API: the front only level. Automated checks, no screen reader pass.
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']

test('without an API: switches disabled with a reason, canned answers, seed room, template letter', async ({ page }) => {
  const calls: string[] = []
  page.on('request', (r) => r.url().includes('/api/') && calls.push(r.url()))
  await page.goto('./')
  await expect(page.getByRole('button', { name: 'IA : non' })).toBeDisabled()
  await expect(page.getByText('Souvenirs pré-écrits', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Entrer dans le couloir' }).click()
  await page.getByRole('button', { name: /Le musée lui-même/ }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Pourquoi cela compte ?' }).click()
  await expect(dialog.getByText('réponse pré-écrite')).toBeVisible()
  await expect(dialog.getByText('Machine à plier en algue pour arroser', { exact: true })).toBeVisible()
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze()
  expect(results.violations.map((v) => v.id)).toEqual([])
  expect(calls).toEqual([])
})

test('the letter works from the keyboard', async ({ page }) => {
  await page.goto('./#s=a1kw-x')
  const button = page.getByRole('button', { name: 'Écrire ma lettre de 2046' })
  await button.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByText(/Chère voyageuse/)).toBeVisible()
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze()
  expect(results.violations.map((v) => v.id)).toEqual([])
})
