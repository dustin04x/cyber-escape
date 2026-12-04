// The tests read the content file, so they keep working when the owner replaces it.
import { expect, type Page } from '@playwright/test'
import file from '../../src/content/innovations.json' with { type: 'json' }

export const content = file
export const cards = [...file.innovations].sort((a, b) => a.year - b.year)

export async function openCard(page: Page, index = 0) {
  await page.goto(`./#/year/${cards[index]!.year}`)
  await expect(page.locator('.play h1')).toHaveText(cards[index]!.fr.title)
}
