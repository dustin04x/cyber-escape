import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { COLOURS } from '../../../src/game/content'
import { contrast, hex } from '../contrast-util'

const css = readFileSync(join(__dirname, '../../../src/game/game.css'), 'utf8')
const token = (name: string) => hex(new RegExp(`--${name}:\\s*(#[0-9a-f]{6});`, 'i').exec(css)![1]!)

describe('contrast of the two-faces tokens', () => {
  const text: [string, string][] = [
    ...['paper', 'card', 'help-soft', 'harm-soft', ...COLOURS].map((bg): [string, string] => ['ink', bg]),
    ['on-dark', 'help'],
    ['on-dark', 'harm'],
    ['on-dark', 'ink'],
    ['on-dark', 'stripe'],
  ]
  it.each(text)('%s text on %s is at least 4.5', (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5)
  })
  it.each(['paper', 'card', 'help-soft', 'harm-soft'])('the focus ring on %s is at least 3', (bg) => {
    expect(contrast(token('focus'), token(bg))).toBeGreaterThanOrEqual(3)
  })
})
