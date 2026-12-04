// What the innovation looks like: a credited photo with its three steps, or the simple emblem.
import type { Lang } from '../i18n/dict'
import { Artwork } from './Artwork'
import type { Card } from './content'
import type { Strings } from './strings'

export function Picture({ card, lang, s, credit = true }: { card: Card; lang: Lang; s: Strings; credit?: boolean }) {
  const photo = card.image
  return (
    <figure className="picture">
      <div className={`frame${photo?.fit === 'contain' ? ' contain' : ''}`}>
        {photo ? (
          <>
            {photo.fit === 'contain' ? <img className="backdrop" src={photo.src} alt="" aria-hidden="true" draggable={false} /> : null}
            <img className="photo" src={photo.src} alt={photo[lang]} draggable={false} />
          </>
        ) : (
          <Artwork art={card.artwork} />
        )}
      </div>
      {card.steps && credit ? (
        <ol className="how" aria-label={s.how}>
          {card.steps[lang].map((step, i) => (
            <li key={step} style={{ animationDelay: `${0.2 + i * 0.45}s` }}>
              {step}
            </li>
          ))}
        </ol>
      ) : null}
      {credit && photo ? (
        <figcaption>
          {photo[lang]}.{' '}
          <a href={photo.url} target="_blank" rel="noreferrer">
            {s.photo} : {photo.credit}
          </a>
        </figcaption>
      ) : null}
    </figure>
  )
}
