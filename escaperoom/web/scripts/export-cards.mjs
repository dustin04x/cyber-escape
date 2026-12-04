// Writes backend/data/cards.json from the web content, the single source the Rust API grounds on.
// Usage: node scripts/export-cards.mjs          (writes the file)
//        node scripts/export-cards.mjs --check  (exits 1 if the file is out of date)
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { EXHIBITS } from '../src/content/exhibits.ts'
import { CARD_EXTRAS, FALLBACK_INSPIRATION } from '../src/content/cards.ts'
import { SEED_INVENTIONS } from '../src/content/seed.ts'
import { GESTURES, MATERIALS, NEEDS, NEED_CAPTIONS } from '../src/machines/atelier.ts'

export function buildCards() {
  const text = (e, lang) => {
    const t = e[lang]
    const plaque = t.plaque.replace(/\[\[(\d)\]\]/g, (_, n) => t.options[n - 1][e.correct[n - 1]])
    return { title: t.title, plaque, limit: t.hidden, ...CARD_EXTRAS[e.id][lang], sources: e.sources.map((s) => s.label) }
  }
  const cards = {
    exhibits: EXHIBITS.map((e) => ({ id: e.id, year: e.year, kind: e.kind, fr: text(e, 'fr'), en: text(e, 'en') })),
    atelier: { materials: MATERIALS, gestures: GESTURES, needs: NEEDS, captions: NEED_CAPTIONS },
    fallbackInspiration: FALLBACK_INSPIRATION,
    seeds: SEED_INVENTIONS,
  }
  return `${JSON.stringify(cards, null, 1)}\n`
}

const file = fileURLToPath(new URL('../../backend/data/cards.json', import.meta.url))
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const json = buildCards()
  if (process.argv.includes('--check')) {
    if (readFileSync(file, 'utf8') !== json) {
      console.error('backend/data/cards.json is out of date. Run: node scripts/export-cards.mjs')
      process.exit(1)
    }
  } else {
    writeFileSync(file, json)
    console.log('wrote backend/data/cards.json')
  }
}
