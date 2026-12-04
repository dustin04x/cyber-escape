import { useState } from 'react'
import type { Invention } from '../code'
import { useI18n } from '../i18n/I18n'
import { GESTURES, MATERIALS, NEEDS, inventionCaption, inventionName, type Word } from '../machines/atelier'
import { Badge } from './Badge'
import { InventionPlaque } from './InventionPlaque'
import { Troupe } from './Troupe'

interface Props {
  invention: Invention | null
  onBuild: (invention: Invention) => void
}

export function AtelierMachine({ invention, onBuild }: Props) {
  const { lang, t } = useI18n()
  const [choice, setChoice] = useState<Invention>(invention ?? [0, 0, 0])

  const set = (slot: 0 | 1 | 2, value: number) => {
    const next: [number, number, number] = [choice[0], choice[1], choice[2]]
    next[slot] = value
    setChoice(next)
  }

  const select = (slot: 0 | 1 | 2, id: string, label: string, words: readonly Word[]) => (
    <label htmlFor={id}>
      {label}{' '}
      <select id={id} value={choice[slot]} onChange={(e) => set(slot, Number(e.target.value))}>
        {words.map((w, i) => (
          <option key={i} value={i}>
            {w[lang]}
          </option>
        ))}
      </select>
    </label>
  )

  return (
    <div className="machine" role="group" aria-labelledby="atelier-title">
      <strong id="atelier-title">{t('atelierTitle')}</strong>
      <p className="src">{t('atelierHelp')}</p>
      {select(0, 'at-m', t('atelierMaterial'), MATERIALS)}
      {select(1, 'at-g', t('atelierGesture'), GESTURES)}
      {select(2, 'at-n', t('atelierNeed'), NEEDS)}
      <button type="button" className="btn" onClick={() => onBuild(choice)}>
        {t('atelierBuild')}
      </button>
      <Troupe parts={choice} onBuild={onBuild} />
      <div role="status" className="ares">
        {invention ? (
          <figure className="invention">
            <InventionPlaque invention={invention} />
            <figcaption>
              <strong>{inventionName(lang, invention)}.</strong> {inventionCaption(lang, invention)} <Badge kind="fiction" />
              <br />
              {t('atelierAdded')}
            </figcaption>
          </figure>
        ) : null}
      </div>
    </div>
  )
}
