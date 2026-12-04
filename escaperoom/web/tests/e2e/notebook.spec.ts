import { expect, test } from '@playwright/test'

test('keeps a stop, copies the link, replays it in a fresh browser, and sends nothing anywhere', async ({ browser }) => {
  const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] })
  const page = await context.newPage()
  const requests: { method: string; url: string; type: string }[] = []
  page.on('request', (r) => requests.push({ method: r.method(), url: r.url(), type: r.resourceType() }))

  await page.goto('./')
  await page.getByRole('button', { name: 'Entrer dans le couloir' }).click()
  await page.getByRole('button', { name: /^2014 Philae/ }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'pizza' }).click()
  await dialog.getByRole('button', { name: 'vide' }).click()
  await dialog.getByRole('button', { name: 'Garder dans mon carnet' }).click()
  await page.keyboard.press('Escape')

  await expect(page.locator('.sheet code')).toHaveText('a2-x')
  await expect(page).toHaveURL(/#s=a2-x$/)
  await page.getByRole('button', { name: 'Copier le lien du carnet' }).click()
  await expect(page.getByText('Lien copié.')).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toMatch(/^http:\/\/127\.0\.0\.1:4173\/#s=a2-x$/)
  await expect(page.locator('.sheet')).toContainText('« pizza » (en vrai : « comète »)')

  // Another device: a new browser context opens the link.
  const other = await browser.newContext()
  const page2 = await other.newPage()
  page2.on('request', (r) => requests.push({ method: r.method(), url: r.url(), type: r.resourceType() }))
  await page2.goto(link)
  await expect(page2.getByRole('button', { name: 'Entrer dans le couloir' })).toHaveCount(0)
  await expect(page2.getByRole('button', { name: /^2014 Philae.*Gardé$/ })).toHaveClass(/kept/)
  await expect(page2.locator('.sheet code')).toHaveText('a2-x')
  await expect(page2.locator('#carnet-title')).toBeFocused()

  // Malformed code: no error, normal start.
  const errors: string[] = []
  const page3 = await other.newPage()
  page3.on('pageerror', (e) => errors.push(e.message))
  page3.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page3.goto('./#s=zzzz-9')
  await expect(page3.getByRole('button', { name: 'Entrer dans le couloir' })).toBeVisible()
  expect(errors).toEqual([])

  // No request other than static GETs from the page's own origin. No fetch, XHR, beacon or socket.
  expect(requests.length).toBeGreaterThan(0)
  for (const r of requests) {
    expect(r.method).toBe('GET')
    expect(r.url.startsWith('http://127.0.0.1:4173/')).toBe(true)
    expect(['document', 'script', 'stylesheet', 'font', 'image', 'other']).toContain(r.type)
  }
  await context.close()
  await other.close()
})

test('prints only the notebook', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Entrer dans le couloir' }).click()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.sheet')).toBeVisible()
  await expect(page.locator('header.topbar')).toBeHidden()
  await expect(page.locator('.stage-scroll')).toBeHidden()
  await expect(page.locator('.noprint').first()).toBeHidden()
})
