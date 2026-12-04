import type { CSSProperties } from 'react'
import { useI18n } from '../i18n/I18n'
import { EXHIBITS } from '../content/exhibits'
import { Emblem } from './Emblem'
import { Lune } from './Lune'

export function Intro({ onEnter }: { onEnter: () => void }) {
  const { t } = useI18n()
  return (
    <section id="intro" className="intro" aria-labelledby="intro-title">
      <div className="observatory">
        <div className="dial" aria-hidden="true" />
        <div className="ring" aria-hidden="true" />
        <div className="orbit" aria-hidden="true">
          {EXHIBITS.map((e, i) => (
            <span key={e.id} className={e.kind === 'fiction' ? 'sat fic' : 'sat'} style={{ '--a': `${i * 30}deg` } as CSSProperties}>
              <span>
                <Emblem id={e.id} />
              </span>
            </span>
          ))}
        </div>
        <Lune className="lune bob" />
      </div>
      <h2 id="intro-title">
        {t('headline')
          .split(' ')
          .map((word, i) => (
            <span key={i}>
              {i > 0 ? ' ' : ''}
              <span className={/\d{4}/.test(word) ? 'word year' : 'word'} style={{ '--i': i } as CSSProperties}>
                {word}
              </span>
            </span>
          ))}
      </h2>
      <p>{t('intro')}</p>
      <button type="button" className="btn enter" onClick={onEnter}>
        {t('enter')}
      </button>
      <p className="note">{t('introNote')}</p>
    </section>
  )
}
