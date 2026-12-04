// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildCards } from '../../scripts/export-cards.mjs'

const root = join(import.meta.dirname, '..', '..', '..')

it('backend/data/cards.json is what the web content produces', () => {
  expect(readFileSync(join(root, 'backend/data/cards.json'), 'utf8')).toBe(buildCards())
})

it('no server secret name appears in the browser code', () => {
  const sources = ['src/services/api.ts', 'src/services/shared.ts', 'src/services/Services.tsx'].map((f) => readFileSync(join(root, 'web', f), 'utf8'))
  for (const s of sources) expect(s).not.toMatch(/SECRET|SERVICE_ROLE|FOUNDRY_API|CLIENT_SECRET|SIGNING/)
})
