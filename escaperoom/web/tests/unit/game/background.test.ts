import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { HEIGHT, PALETTES, WIDTH, draw } from '../../../scripts/gen-background.mjs'
import { contrast, hex } from '../contrast-util'

const root = join(__dirname, '../../..')
const css = readFileSync(join(root, 'src/game/game.css'), 'utf8')
const token = (name: string) => new RegExp(`--${name}:\\s*(#[0-9a-f]{6});`, 'i').exec(css)![1]!
const INK = hex(token('ink'))

describe('pixel background', () => {
  it('is 16:9', () => expect(WIDTH / HEIGHT).toBeCloseTo(16 / 9))

  it.each([
    ['paper', 'paper'],
    ['help', 'help-soft'],
    ['harm', 'harm-soft'],
  ] as const)('%s: the file is up to date, shares the page colour and stays pale behind text', (name, sky) => {
    const file = readFileSync(join(root, `public/bg-${name}.svg`), 'utf8')
    expect(file).toBe(draw(PALETTES[name]))
    expect(PALETTES[name].sky).toBe(token(sky))
    for (const colour of Object.values(PALETTES[name])) expect(contrast(INK, hex(colour)), colour).toBeGreaterThanOrEqual(7)
    // Text and focus ring sit directly on the art.
    for (const colour of Object.values(PALETTES[name])) expect(contrast(hex(token('focus')), hex(colour)), colour).toBeGreaterThanOrEqual(3)
    // Nothing is fetched from outside.
    expect(file.replace('http://www.w3.org/2000/svg', '')).not.toMatch(/http|href|url\(/)
  })
})
