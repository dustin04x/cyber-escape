// The one content file of the site. Replace it and rebuild: no code change.
import file from '../content/innovations.json'
import { parseContent, type Content } from './content'

function load(): Content {
  const parsed = parseContent(file)
  if (!parsed.ok) throw new Error(`content/innovations.json is invalid:\n${parsed.errors.join('\n')}`)
  return parsed.content
}

export const CONTENT: Content = load()
