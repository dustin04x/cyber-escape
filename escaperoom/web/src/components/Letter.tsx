import { useState } from 'react'
import type { Invention } from '../code'
import { useI18n } from '../i18n/I18n'
import { useServices } from '../services/Services'
import { EXHIBITS } from '../content/exhibits'
import type { ExhibitId, Lang } from '../content/types'
import type { Line } from '../services/api'
import { inventionName } from '../machines/atelier'
import { LineView } from './LineView'

export function templateLetter(lang: Lang, titles: readonly string[], invention: string | null): string {
  const list = titles.join(', ')
  if (lang === 'fr') {
    const made = invention ? `Votre invention, ${invention}, est exposée dans la salle de 2046.\n` : ''
    return `Chère voyageuse, cher voyageur,\nVous avez gardé ${titles.length} souvenir(s) : ${list}.\n${made}Il reste du temps pour que tout cela devienne vrai.\nLune`
  }
  const made = invention ? `Your invention, ${invention}, is on display in the 2046 room.\n` : ''
  return `Dear traveller,\nYou kept ${titles.length} memory(ies): ${list}.\n${made}There is still time to make all of this true.\nLune`
}

// Uses only the kept titles and the assembled invention name, never visitor free text.
export function Letter({ kept, invention }: { kept: readonly ExhibitId[]; invention: Invention | null }) {
  const { lang, t } = useI18n()
  const { api, aiOn } = useServices()
  const [line, setLine] = useState<Line | null>(null)
  const [busy, setBusy] = useState(false)

  const write = async () => {
    const titles = EXHIBITS.filter((e) => kept.includes(e.id)).map((e) => e[lang].title)
    const fallback: Line = {
      text: templateLetter(lang, titles, invention ? inventionName(lang, invention) : null),
      source: 'prewritten',
      mark: 'imagined',
    }
    if (!aiOn) return setLine(fallback)
    setBusy(true)
    const r = await api.letter(lang, kept, invention)
    setBusy(false)
    setLine(r.ok ? r.value : { ...fallback, reason: 'resting' })
  }

  return (
    <div className="letter">
      <button type="button" className="btn alt noprint" disabled={kept.length === 0 || busy} onClick={write}>
        {t('letterButton')}
      </button>
      <div role="status">{busy ? <p>{t('waiting')}</p> : line ? <LineView line={line} /> : null}</div>
    </div>
  )
}
