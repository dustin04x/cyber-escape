import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('ask Lune, challenge the Shadow, run the argument, publish and write the letter', async ({ page }) => {
  const posts: string[] = []
  page.on('request', (r) => r.method() === 'POST' && posts.push(new URL(r.url()).pathname))
  await page.goto('./')
  await expect(page.getByText('Mode simulé (sans IA)')).toBeVisible()
  expect(posts).toEqual([])
  await page.getByRole('button', { name: 'IA : non' }).click()
  await page.getByRole('button', { name: 'Mémoire collective : non' }).click()
  await page.getByRole('button', { name: 'Entrer dans le couloir' }).click()

  await page.getByRole('button', { name: /Philae/ }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Votre question (160 caractères)').fill('Pourquoi cela compte ?')
  await page.keyboard.press('Enter')
  await expect(dialog.getByText(/réponse simulée, sans IA/)).toBeVisible()
  await dialog.getByRole('button', { name: 'Retourner la lune (face cachée)' }).click()
  await dialog.getByRole('button', { name: "Défier l'Ombre" }).click()
  await expect(dialog.getByText('Un échec partiel compte-t-il comme une réussite ?')).toBeVisible()
  await dialog.getByRole('button', { name: 'Fermer' }).click()

  await page.getByRole('button', { name: /2032/ }).click()
  await dialog.locator('button', { hasText: /.+/ }).first().waitFor()
  // Fill both gaps (any answer fills them), then the machine appears.
  for (let i = 0; i < 2; i++) await dialog.getByRole('group', { name: 'Il me manque un mot. Lequel ?' }).getByRole('button').first().click()
  await dialog.getByRole('button', { name: 'Faire discuter les conservateurs' }).click()
  await expect(dialog.getByText(/Gardienne : FICTION/)).toBeVisible()
  await expect(dialog.locator('.turns li')).toHaveCount(3)
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(results.violations.map((v) => `${v.id} ${v.nodes[0]?.target.join(' ')}`)).toEqual([])
  await dialog.getByRole('button', { name: 'Garder dans mon carnet' }).click()
  await dialog.getByRole('button', { name: 'Fermer' }).click()

  await page.getByRole('button', { name: /Le musée lui-même/ }).click()
  await dialog.getByRole('button', { name: 'Exposer mon invention' }).click()
  await expect(dialog.getByText('Votre invention est exposée pour 30 jours.')).toBeVisible()
  await dialog.getByRole('button', { name: 'Fermer' }).click()

  await page.getByRole('button', { name: 'Écrire ma lettre de 2046' }).click()
  await expect(page.getByText(/Je garde avec vous/)).toBeVisible()
  expect(new Set(posts)).toEqual(new Set(['/api/ask', '/api/challenge', '/api/atelier', '/api/keep', '/api/room/publish', '/api/letter']))
})
