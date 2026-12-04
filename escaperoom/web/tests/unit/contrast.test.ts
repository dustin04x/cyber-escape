import { describe, expect, it } from 'vitest'
import { eraSky } from '../../src/design/era'
import { blend, contrast, hex, hsl, tokens } from './contrast-util'

const AA = 4.5
const t = tokens()
const c = (name: string) => hex(t[name]!)

describe('WCAG AA contrast of the design tokens', () => {
  const pairs: [string, string, string][] = [
    ['cream on navy', 'cream', 'navy'],
    ['cream on royal', 'cream', 'royal'],
    ['cream on ink (dialog)', 'cream', 'ink'],
    ['moon on ink (focus, gaps, links)', 'moon', 'ink'],
    ['moon on navy (year, timer)', 'moon', 'navy'],
    ['ink on moon (buttons, pressed toggles)', 'ink', 'moon'],
    ['ink on cream (orbs, badges, notebook)', 'ink', 'cream'],
    ['ink on violet (fiction badge)', 'ink', 'violet'],
    ['violet on ink (false memory)', 'violet', 'ink'],
    ['back-ink on back-bg (hidden side)', 'back-ink', 'back-bg'],
    ['link on paper (notebook links)', 'link-on-paper', 'cream'],
    ['ink on mint', 'ink', 'mint'],
  ]
  it.each(pairs)('%s is at least 4.5', (_label, fg, bg) => {
    expect(contrast(c(fg), c(bg))).toBeGreaterThanOrEqual(AA)
  })

  it('keeps cream and moon text readable on the sky of every year from 2006 to 2046', () => {
    for (let y = 2006; y <= 2046; y++) {
      const sky = eraSky(y)
      for (const bg of [sky.sky1, sky.sky2]) {
        expect(contrast(c('cream'), hsl(bg)), `cream ${y} ${bg}`).toBeGreaterThanOrEqual(AA)
        expect(contrast(c('moon'), hsl(bg)), `moon ${y} ${bg}`).toBeGreaterThanOrEqual(AA)
      }
    }
  })

  it('keeps unlit corridor text readable: dimmed to its opacity and darkened by the overlay, on every sky', () => {
    const opacity = Number(t['unlit-opacity'])
    const dark = Number(t['dark-alpha'])
    const night: [number, number, number] = [3, 6, 22] // the overlay colour
    const stageShade: [number, number, number] = [3, 8, 30] // the stage background, at 55 % over the sky
    for (let y = 2006; y <= 2046; y++) {
      const sky = eraSky(y)
      for (const skyColor of [sky.sky1, sky.sky2]) {
        const floor = blend(stageShade, hsl(skyColor), 0.55)
        const text = blend(c('cream'), floor, opacity)
        const seenText = blend(night, text, dark)
        const seenFloor = blend(night, floor, dark)
        expect(contrast(seenText, seenFloor), `unlit ${y} ${skyColor}`).toBeGreaterThanOrEqual(AA)
      }
    }
  })

  it('keeps the page caption readable on a white page (worst case under a translucent black)', () => {
    expect(contrast([255, 255, 255], blend([0, 0, 0], [255, 255, 255], 0.8))).toBeGreaterThanOrEqual(AA)
  })

  it('has a visible 3 px focus ring: moon on ink and on navy is at least 3', () => {
    expect(contrast(c('moon'), c('ink'))).toBeGreaterThanOrEqual(3)
    expect(contrast(c('moon'), c('navy'))).toBeGreaterThanOrEqual(3)
  })
})
