// Fails the build when the content file is invalid. Usage: node scripts/validate-content.mjs [file]
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseContent } from '../src/game/content.ts'

const file = process.argv[2] ?? fileURLToPath(new URL('../src/content/innovations.json', import.meta.url))
let parsed
try {
  parsed = parseContent(JSON.parse(readFileSync(file, 'utf8')))
} catch (error) {
  console.error(`${file}: ${error.message}`)
  process.exit(1)
}
for (const warning of parsed.warnings) console.warn(`warning: ${warning}`)
if (!parsed.ok) {
  for (const error of parsed.errors) console.error(`error: ${error}`)
  process.exit(1)
}
console.log(`content ok: ${parsed.content.innovations.length} cards`)
