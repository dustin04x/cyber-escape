import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// Automated checks only. They find some problems, not all. No screen reader pass was done.
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']

async function scan(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze()
  const summary = results.violations.map((v) => `${v.impact} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)
  expect(summary, `axe violations on ${label}`).toEqual([])
}

async function enter(page: Page) {
  await page.goto('./')
  await page.getByRole('button', { name: 'Entrer dans le couloir' }).click()
}

test.describe('axe scan, WCAG 2.0 and 2.1 A and AA, no violation of any impact', () => {
  test('arrival', async ({ page }) => {
    await page.goto('./')
    await scan(page, 'arrival')
  })

  test('arrival in English', async ({ page }) => {
    await page.goto('./')
    await page.getByRole('button', { name: 'EN, switch to English' }).click()
    await scan(page, 'arrival EN')
  })

  test('corridor, at the start and with the lamp moved', async ({ page }) => {
    await enter(page)
    await scan(page, 'corridor 2006')
    await page.getByLabel('Avancer dans le temps').fill('2030')
    await scan(page, 'corridor 2030')
    await page.getByLabel('Avancer dans le temps').fill('2046')
    await scan(page, 'corridor 2046')
  })

  test('corridor in Lire facilement and with a tour on', async ({ page }) => {
    await enter(page)
    await page.getByRole('button', { name: 'Lire facilement' }).click()
    await scan(page, 'corridor easy')
    await page.getByRole('button', { name: 'Lire facilement' }).click()
    await page.getByRole('button', { name: 'Ciel (3 étapes)' }).click()
    await page.keyboard.press('Escape')
    await scan(page, 'corridor with a tour')
  })

  test('list view', async ({ page }) => {
    await enter(page)
    await page.getByRole('button', { name: 'Voir la liste' }).click()
    await scan(page, 'list')
  })

  test('exhibit dialog, in each state', async ({ page }) => {
    await enter(page)
    await page.getByRole('button', { name: /^2014 Philae/ }).click()
    const d = page.getByRole('dialog')
    await scan(page, 'dialog, gaps open')
    await d.getByRole('button', { name: 'pizza' }).click()
    await scan(page, 'dialog, after a wrong word')
    await d.getByRole('button', { name: 'vide' }).click()
    await d.getByRole('button', { name: 'Retourner la lune (face cachée)' }).click()
    await scan(page, 'dialog, complete with the hidden side')
    await d.getByRole('button', { name: 'Garder dans mon carnet' }).click()
    await scan(page, 'dialog, kept')
  })

  test('fiction exhibit dialog and the DART and Atelier machines', async ({ page }) => {
    await enter(page)
    await page.getByRole('button', { name: /^2022 DART/ }).click()
    let d = page.getByRole('dialog')
    await d.getByRole('button', { name: '33', exact: true }).click()
    await d.getByRole('button', { name: 'change' }).click()
    await d.getByRole('button', { name: 'Impact' }).click()
    await scan(page, 'DART machine with a result')
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: /^2032 Le parapluie/ }).click()
    d = page.getByRole('dialog')
    await scan(page, 'fiction dialog')
    await d.getByRole('button', { name: 'stocke' }).click()
    await d.getByRole('button', { name: 'arrose' }).click()
    await d.getByRole('button', { name: 'Fabriquer' }).click()
    await scan(page, 'Atelier machine with an invention')
  })

  test('notebook with kept stops, an invention and a false memory', async ({ page }) => {
    await page.goto('./#s=a1kw-120')
    await scan(page, 'notebook replayed')
    await page.getByRole('button', { name: /^2014 Philae/ }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'pizza' }).click()
    await page.keyboard.press('Escape')
    await scan(page, 'notebook with a false memory')
  })

  test('with sound on and a caption showing', async ({ page }) => {
    await enter(page)
    await page.getByRole('button', { name: 'Son : non' }).click()
    await scan(page, 'sound on, caption showing')
  })

  test('phone width, list first and corridor', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } })
    const page = await ctx.newPage()
    await enter(page)
    await scan(page, 'phone list')
    await page.getByRole('button', { name: 'Voir le couloir' }).click()
    await scan(page, 'phone corridor')
    await ctx.close()
  })
})
