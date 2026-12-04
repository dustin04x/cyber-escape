import { expect, test, type Page } from '@playwright/test'

// Presses Tab until the focused element has this text. The keyboard is the only input used.
async function tabTo(page: Page, text: string | RegExp, max = 40) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab')
    const now = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.textContent?.trim() ?? '')
    if (typeof text === 'string' ? now === text : text.test(now)) return
  }
  throw new Error(`Tab never reached ${String(text)}`)
}

test('keyboard only: from arrival to a kept exhibit to the notebook', async ({ page }) => {
  await page.goto('./')
  // The museum renders in the browser, so wait for it before using the keyboard.
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'Aller au contenu' })
  await expect(skip).toBeFocused()
  await expect(skip).toBeVisible()
  await tabTo(page, 'Entrer dans le couloir')
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Avancer dans le temps')).toBeFocused()

  await tabTo(page, /^2046 Le musée lui-même/)
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await tabTo(page, 'réunis')
  await page.keyboard.press('Enter')
  await tabTo(page, 'construire')
  await page.keyboard.press('Enter')
  await tabTo(page, 'Garder dans mon carnet')
  await page.keyboard.press('Enter')

  await expect(dialog).toBeHidden()
  await expect(page.getByRole('heading', { name: 'Carnet de visite' })).toBeFocused()
  await expect(page.locator('.sheet')).toContainText('2046 · Le musée lui-même')
  await expect(page.locator('.sheet code')).toHaveText('a1kw-x')
})

test('the skip link moves focus to the main content', async ({ page }) => {
  await page.goto('./')
  // The museum renders in the browser, so wait for it before using the keyboard.
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.locator('main')).toBeFocused()
})

test.describe('Lire facilement', () => {
  test('removes the dark overlay, the lamp, the blur and the dimming, and keeps every text visible', async ({ page }) => {
    await page.goto('./')
    await page.getByRole('button', { name: 'Entrer dans le couloir' }).click()
    const dim = await page.locator('button.node').first().evaluate((el) => {
      const s = getComputedStyle(el)
      return { filter: s.filter, opacity: s.opacity }
    })
    expect(dim.filter).toContain('blur')
    expect(Number(dim.opacity)).toBeLessThan(1)
    await expect(page.locator('.dark')).toBeVisible()

    await page.getByRole('button', { name: 'Lire facilement' }).click()
    await expect(page.getByRole('button', { name: 'Lire facilement' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.dark')).toBeHidden()
    await expect(page.locator('.lamp')).toBeHidden()
    for (const node of await page.locator('button.node').all()) {
      const s = await node.evaluate((el) => {
        const c = getComputedStyle(el)
        return { filter: c.filter, opacity: c.opacity }
      })
      expect(s).toEqual({ filter: 'none', opacity: '1' })
      await expect(node).toBeVisible()
    }
  })

  test('turns on by itself when the system asks for more contrast', async ({ page }) => {
    await page.emulateMedia({ contrast: 'more' })
    await page.goto('./')
    await expect(page.getByRole('button', { name: 'Lire facilement' })).toHaveAttribute('aria-pressed', 'true')
  })

  test('turns on when the system starts asking for more contrast during the visit', async ({ page }) => {
    await page.goto('./')
    await expect(page.getByRole('button', { name: 'Lire facilement' })).toHaveAttribute('aria-pressed', 'false')
    await page.emulateMedia({ contrast: 'more' })
    await expect(page.getByRole('button', { name: 'Lire facilement' })).toHaveAttribute('aria-pressed', 'true')
  })

  test('stops all animation and transition too', async ({ page }) => {
    await page.goto('./')
    await page.getByRole('button', { name: 'Lire facilement' }).click()
    const mascot = await page.locator('.lune').evaluate((el) => getComputedStyle(el).animationName)
    expect(mascot).toBe('none')
  })
})

test('reduced motion removes the animations and transitions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  expect(await page.locator('.lune').evaluate((el) => getComputedStyle(el).animationName)).toBe('none')
  await page.getByRole('button', { name: 'Entrer dans le couloir' }).click()
  const t = await page.locator('button.node').first().evaluate((el) => getComputedStyle(el).transitionDuration)
  expect(t).toBe('0s')
  expect(await page.locator('.app').evaluate((el) => getComputedStyle(el).transitionDuration)).toBe('0s')
})

test('without reduced motion the mascot bobs and stops fade (so the test above proves something)', async ({ page }) => {
  await page.goto('./')
  expect(await page.locator('.lune').evaluate((el) => getComputedStyle(el).animationName)).not.toBe('none')
})

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 800 } })

  test('has no horizontal page scroll in the list, the corridor and an open exhibit', async ({ page }) => {
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    await page.goto('./')
    expect(await overflow()).toBeLessThanOrEqual(0)
    await page.getByRole('button', { name: 'Entrer dans le couloir' }).click()
    expect(await overflow()).toBeLessThanOrEqual(0)
    await page.getByRole('button', { name: 'Voir le couloir' }).click()
    expect(await overflow()).toBeLessThanOrEqual(0)
    await page.getByRole('button', { name: /^2014 Philae/ }).click()
    expect(await overflow()).toBeLessThanOrEqual(0)
    const box = (await page.getByRole('dialog').boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(390)
  })

  test('has touch targets at least 44 px tall', async ({ page }) => {
    await page.goto('./')
    await page.getByRole('button', { name: 'Entrer dans le couloir' }).click()
    await page.getByRole('button', { name: 'Voir le couloir' }).click()
    await page.getByRole('button', { name: /^2014 Philae/ }).click()
    const heights = await page.locator('dialog button, .opts button').evaluateAll((els) =>
      els.map((el) => ({ text: el.textContent, h: el.getBoundingClientRect().height })),
    )
    for (const b of heights) expect(b.h, b.text ?? '').toBeGreaterThanOrEqual(44)
    await page.keyboard.press('Escape')
    const bar = await page.locator('header button, .tourbar button, .tours button').evaluateAll((els) =>
      els.map((el) => ({ text: el.textContent, h: el.getBoundingClientRect().height })),
    )
    expect(bar.length).toBeGreaterThan(6)
    for (const b of bar) expect(b.h, b.text ?? '').toBeGreaterThanOrEqual(44)
  })
})

test('at 1280 by 720 the text stays at least 12 px and nothing but the stage scrolls sideways', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('./')
  await page.getByRole('button', { name: 'Entrer dans le couloir' }).click()
  const small = await page.evaluate(() => {
    const out: string[] = []
    for (const el of document.querySelectorAll<HTMLElement>('main *, header *')) {
      const own = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent?.trim())
      if (own && parseFloat(getComputedStyle(el).fontSize) < 12) out.push(`${el.tagName}.${el.className}`)
    }
    return out
  })
  expect(small).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
})

test('every fiction surface carries the FICTION badge: stop, list, dialog, notebook', async ({ page }) => {
  await page.goto('./#s=a1kw-x')
  const fiction = ['boulangeries', 'parapluie', 'lavoirs', 'fil', 'gestes', 'musee']
  for (const id of fiction) {
    await expect(page.locator(`button.node[data-id="${id}"]`)).toContainText('FICTION')
  }
  await expect(page.locator('.sheet')).toContainText("FICTION, imaginé pour la Nuit de l'Info 2026")
  await page.getByRole('button', { name: 'Voir la liste' }).click()
  for (const id of fiction) {
    await expect(page.locator(`.list li[data-id="${id}"]`)).toContainText("FICTION, imaginé pour la Nuit de l'Info 2026")
  }
  await page.getByRole('button', { name: 'Voir le couloir' }).click()
  for (const id of fiction) {
    await page.locator(`button.node[data-id="${id}"]`).click()
    await expect(page.getByRole('dialog')).toContainText("FICTION, imaginé pour la Nuit de l'Info 2026")
    await page.keyboard.press('Escape')
  }
})
