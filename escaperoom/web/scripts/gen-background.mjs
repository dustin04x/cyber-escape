// Draws the page background: an original pixel landscape on a 320 x 180 grid (16:9), one file per palette.
// Run `node scripts/gen-background.mjs` after changing it. The SVGs in public/ are committed.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const WIDTH = 320
export const HEIGHT = 180
/** Size of one art pixel, in grid units. */
const P = 2

// Sky colours are the page tokens: --paper, --help-soft, --harm-soft. Everything stays pale so ink and cards stand out.
export const PALETTES = {
  paper: { sky: '#fff8ec', cloud: '#ffffff', shade: '#fbedd0', far: '#fbeccb', near: '#f5dfae', ground: '#eed398', block: '#f8dc95', light: '#fdedc4', spark: '#f2cb6c' },
  help: { sky: '#d6f7e4', cloud: '#f4fff8', shade: '#c4efd7', far: '#c3eed4', near: '#ace4c2', ground: '#9bdab4', block: '#f6e2a6', light: '#fcefca', spark: '#ffffff' },
  harm: { sky: '#e9e4ee', cloud: '#f6f4f8', shade: '#dcd5e4', far: '#dbd3e3', near: '#cdc3d8', ground: '#c2b6cf', block: '#d5cbd9', light: '#e2dbe6', spark: '#ffffff' },
}

export function draw(c) {
  const out = []
  const rect = (x, y, w, h, fill) => out.push(`<path fill="${fill}" d="M${x} ${y}h${w}v${h}h${-w}z"/>`)
  /** A stepped dome: one row of art pixels at a time. */
  const dome = (cx, base, rx, ry, fill) => {
    for (let y = P; y <= ry; y += P) {
      const half = Math.round((rx * Math.sqrt(1 - ((y - P) / ry) ** 2)) / P) * P
      rect(cx - half, base - y, half * 2, P, fill)
    }
  }
  const cloud = (x, y) => {
    for (const [dx, dy, rx, ry] of [[0, 0, 14, 8], [14, 0, 16, 14], [30, 0, 12, 10]]) dome(x + dx, y + dy, rx, ry, c.cloud)
    rect(x - 12, y, 52, P * 2, c.cloud)
    rect(x - 8, y + P * 2, 44, P, c.shade)
  }
  const block = (x, y) => {
    rect(x, y, 14, 14, c.block)
    rect(x, y, 14, P, c.light)
    rect(x, y, P, 14, c.light)
    rect(x + P, y + 12, 12, P, c.spark)
    rect(x + 12, y + P, P, 10, c.spark)
    rect(x + 6, y + 6, P, P, c.light)
  }
  /** A small twinkle: a lit heart and four separate dots. */
  const spark = (x, y) => {
    rect(x - 1, y - 1, P, P, c.spark)
    for (const [dx, dy] of [[0, -3], [0, 3], [-3, 0], [3, 0]]) rect(x + dx - 0.5, y + dy - 0.5, 1, 1, c.spark)
  }
  const flower = (x, y) => {
    rect(x, y, P, P * 3, c.ground)
    for (const [dx, dy] of [[0, -2], [-1.5, -1], [1.5, -1], [0, 0]]) rect(x + dx * P, y + dy * P, P, P, c.cloud)
    rect(x, y - P, P, P, c.spark)
  }
  /** A round tree: a trunk and a stepped crown with a lit side. */
  const tree = (x, base) => {
    rect(x - 2, base - 12, 4, 12, c.ground)
    dome(x, base - 10, 10, 16, c.near)
    rect(x - 10, base - 10, 20, P, c.near)
    rect(x - 6, base - 20, P, 4, c.far)
    rect(x - 4, base - 22, P, P, c.far)
  }

  rect(0, 0, WIDTH, HEIGHT, c.sky)
  cloud(24, 34)
  cloud(250, 26)
  cloud(138, 18)
  cloud(66, 84)
  cloud(224, 94)
  for (const [x, y] of [[12, 62], [76, 22], [118, 56], [196, 40], [236, 62], [304, 52], [166, 100]]) spark(x, y)
  for (const [x, y] of [[40, 58], [54, 58], [268, 70], [282, 56]]) block(x, y)
  for (const [x, rx, ry] of [[30, 66, 48], [128, 54, 34], [200, 62, 52], [300, 58, 40]]) dome(x, 158, rx, ry, c.far)
  for (const [x, rx, ry] of [[0, 52, 26], [86, 60, 22], [160, 48, 30], [258, 70, 26]]) dome(x, 164, rx, ry, c.near)
  // Spots on the far hills, and trees between the two ranges.
  for (const [x, y] of [[22, 122], [40, 134], [194, 118], [212, 130], [124, 136], [306, 130]]) rect(x, y, 4, 6, c.shade)
  for (const x of [58, 122, 212, 298]) tree(x, 158)
  rect(0, 162, WIDTH, HEIGHT - 162, c.ground)
  for (let x = 0; x < WIDTH; x += 8) rect(x, 162, 4, P, c.near)
  for (let y = 168; y < HEIGHT; y += 6) for (let x = (y % 12) / 2; x < WIDTH; x += 12) rect(x, y, 6, 6, c.near)
  for (const x of [18, 70, 112, 148, 182, 232, 292]) flower(x, 158)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges">${out.join('')}</svg>\n`
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [name, palette] of Object.entries(PALETTES)) writeFileSync(join(fileURLToPath(new URL('../public', import.meta.url)), `bg-${name}.svg`), draw(palette))
}
