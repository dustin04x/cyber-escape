// What a choice does: the bloom (fast, nothing to tap) and the crack (slow, hands-on).
import { useEffect, useRef, useState, type Ref } from 'react'
import type { Lang } from '../i18n/dict'
import { Picture } from './Picture'
import type { Card, Content } from './content'
import { aim, type Choice } from './state'
import { fill, type Strings } from './strings'
import { Fiction, describeEffects } from './ui'
import { Sources } from './PlayCard'

interface Props {
  content: Content
  card: Card
  lang: Lang
  s: Strings
  easy: boolean
  headingRef: Ref<HTMLHeadingElement>
}

function Prediction({ card, s, lang, text, ref }: Pick<Props, 'card' | 's' | 'lang'> & { text: string; ref?: Ref<HTMLDivElement> }) {
  return (
    <div className="panel prediction" ref={ref} tabIndex={-1} lang={lang}>
      <h2>{fill(s.inYear, { year: card.horizonYear })}</h2>
      <p>{text}</p>
    </div>
  )
}

function More({ s, onClick }: { s: Strings; onClick: () => void }) {
  return (
    <button type="button" className="wide" onClick={onClick}>
      {s.more}
    </button>
  )
}

export function Bloom({ content, card, lang, s, easy, headingRef }: Props) {
  const [more, setMore] = useState(false)
  const all = card[lang].helpful.moments
  const moments = easy && !more ? all.slice(0, 1) : all
  return (
    <div className="scroll bloom">
      <Fiction s={s} />
      <h1 tabIndex={-1} ref={headingRef}>
        {s.helpedTitle}
      </h1>
      <p className="about">
        {card.year}, {card[lang].title}
        {card.kind === 'imagined' ? ` (${s.imaginedTag})` : ''}
      </p>
      <div className={`grown colour-${card.colour}`}>
        <Picture card={card} lang={lang} s={s} />
      </div>
      <ul className="moments">
        {moments.map((m, i) => (
          <li key={m} className="panel pop" style={{ animationDelay: `${0.25 + i * 0.35}s` }}>
            {m}
          </li>
        ))}
      </ul>
      {moments.length < all.length ? <More s={s} onClick={() => setMore(true)} /> : null}
      <Prediction card={card} s={s} lang={lang} text={card[lang].helpful.prediction} />
      <p className="changes">{describeEffects(content, lang, s, card.effects.helpful)}</p>
      <Sources card={card} s={s} />
    </div>
  )
}

export function Crack(props: Props & { choice: Extract<Choice, { side: 'harm' }>; fresh: boolean; onRepair: (safeguard: string) => void }) {
  const { content, card, lang, s, easy, headingRef, choice, fresh, onRepair } = props
  const harm = card[lang].harmful
  const [more, setMore] = useState(false)
  const reachable = easy && !more ? 1 : harm.moments.length
  // A card seen again shows everything at once.
  const [revealed, setRevealed] = useState(fresh ? 0 : harm.moments.length)
  const shown = Math.min(revealed, reachable)
  const open = shown >= reachable
  const fixed = content.safeguards.find((g) => g.id === choice.repair)
  const verdict = fixed ? { good: s.goodAim, elsewhere: s.elsewhere, missed: s.missed }[aim(card, fixed.gauge)] : null

  // The tapped button disappears when its step is done: the focus follows to what replaced it.
  const prediction = useRef<HTMLDivElement>(null)
  const healed = useRef<HTMLDivElement>(null)
  const tapped = useRef(false)
  useEffect(() => {
    if (open && tapped.current) prediction.current?.focus()
  }, [open])
  const repairedNow = useRef(Boolean(fixed))
  useEffect(() => {
    if (fixed && !repairedNow.current) healed.current?.focus()
    repairedNow.current = Boolean(fixed)
  }, [fixed])

  return (
    <div className="scroll crack">
      <Fiction s={s} />
      <h1 tabIndex={-1} ref={headingRef}>
        {s.harmedTitle}
      </h1>
      <p className="about">
        {card.year}, {card[lang].title}
        {card.kind === 'imagined' ? ` (${s.imaginedTag})` : ''}
      </p>
      <div className={fixed ? 'broken healed' : 'broken'} aria-hidden="true">
        {['left', 'right'].map((half) => (
          <div key={half} className={`half ${half} colour-${card.colour}`}>
            <Picture card={card} lang={lang} s={s} credit={false} />
          </div>
        ))}
        {fixed ? <span className="patch" /> : null}
      </div>
      <ul className="moments" aria-live="polite">
        {harm.moments.slice(0, shown).map((m) => (
          <li key={m} className="panel fade">
            {m}
          </li>
        ))}
      </ul>
      {!open ? (
        <button
          type="button"
          className="chunky wide who"
          onClick={() => {
            tapped.current = true
            setRevealed(shown + 1)
          }}
        >
          {s.who}
        </button>
      ) : (
        <>
          {reachable < harm.moments.length ? (
            <More
              s={s}
              onClick={() => {
                setMore(true)
                setRevealed(harm.moments.length)
              }}
            />
          ) : null}
          <Prediction card={card} s={s} lang={lang} text={harm.prediction} ref={prediction} />
          <p className="changes">{describeEffects(content, lang, s, card.effects.harmful)}</p>
          {fixed ? (
            <div className="panel verdict" ref={healed} tabIndex={-1}>
              <h2>{verdict}</h2>
              <p>{harm.repair}</p>
              <p className="chosen">{fixed[lang]}</p>
            </div>
          ) : (
            <div className="panel">
              <h2>{s.canAct}</h2>
              <div className="safeguards">
                {content.safeguards.map((g) => (
                  <button key={g.id} type="button" onClick={() => onRepair(g.id)}>
                    {g[lang]}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
      <Sources card={card} s={s} />
    </div>
  )
}
