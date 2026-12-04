import { parseContent, type Content } from '../../../src/game/content'
import raw from '../../fixtures/three-cards.json'

export const rawFixture = (): typeof raw => structuredClone(raw)

export function fixture(): Content {
  const parsed = parseContent(rawFixture())
  if (!parsed.ok) throw new Error(parsed.errors.join('\n'))
  return parsed.content
}
