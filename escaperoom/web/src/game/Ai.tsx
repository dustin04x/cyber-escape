// "Forge your card" and "The 2046 front page". Both say plainly that Gemini writes them.
import { useEffect, useRef, useState, type Ref } from 'react'
import { IDEA_MAX, parseForged, parseJournal, type Forged, type Journal } from '../ai/shapes'
import type { Lang } from '../i18n/dict'
import type { Content } from './content'
import type { ChoiceSide, Choices } from './state'
import { describeEffects } from './ui'
import type { Strings } from './strings'

export function useAiEnabled(): boolean | null {
  const [enabled, setEnabled] = useState<boolean | null>(null)
  useEffect(() => {
    let alive = true
    Promise.resolve()
      .then(() => fetch('/api/museum-ai'))
      .then((r) => r.json())
      .then((d) => alive && setEnabled(d.enabled === true))
      .catch(() => alive && setEnabled(false))
    return () => {
      alive = false
    }
  }, [])
  return enabled
}

async function post<T>(body: unknown, parse: (v: unknown) => T): Promise<T> {
  const res = await fetch('/api/museum-ai', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  if (!res.ok) throw new Error(String(res.status))
  return parse(await res.json())
}

const COPY = {
  fr: {
    title: 'Forge ta carte',
    intro: 'Imagine une invention. Gemini en fait une carte à deux faces, et tu choisis la tienne.',
    label: 'Ton invention',
    placeholder: 'Un parapluie qui produit de l’électricité',
    go: 'Forger la carte',
    again: 'Une autre idée',
    wait: 'La forge chauffe…',
    ideas: ['Une encre qui avale la pollution', 'Un casque pour partager ses rêves', 'Des abeilles robots'],
    notice: 'Réservé aux 18 ans et plus. Ton texte est envoyé à Google Gemini : n’écris rien de personnel.',
    ai: 'Écrit par une IA (Gemini). Scénario imaginé, il peut se tromper.',
    refused: 'La forge ne peut pas fabriquer cette idée. Essaie une autre invention.',
    off: 'La forge est éteinte pour le moment. Les 41 cartes restent ouvertes.',
    error: 'La forge a calé. Réessaie dans un instant.',
    front: 'Lire la une de 2046',
    frontWait: 'Les rotatives tournent…',
    paper: 'Le Quotidien de 2046',
  },
  en: {
    title: 'Forge your card',
    intro: 'Imagine an invention. Gemini turns it into a two-sided card, and you pick your side.',
    label: 'Your invention',
    placeholder: 'An umbrella that makes electricity',
    go: 'Forge the card',
    again: 'Another idea',
    wait: 'The forge is heating up…',
    ideas: ['An ink that swallows pollution', 'A headset to share dreams', 'Robot bees'],
    notice: 'For ages 18 and over. Your text is sent to Google Gemini: write nothing personal.',
    ai: 'Written by an AI (Gemini). An imagined scenario, it can be wrong.',
    refused: 'The forge cannot make this idea. Try another invention.',
    off: 'The forge is off for now. The 41 cards stay open.',
    error: 'The forge stalled. Try again in a moment.',
    front: 'Read the 2046 front page',
    frontWait: 'The presses are rolling…',
    paper: 'The 2046 Daily',
  },
}

export function Forge({ content, lang, s, headingRef }: { content: Content; lang: Lang; s: Strings; headingRef: Ref<HTMLHeadingElement> }) {
  const c = COPY[lang]
  const enabled = useAiEnabled()
  const [idea, setIdea] = useState('')
  const [card, setCard] = useState<Forged | null>(null)
  const [side, setSide] = useState<ChoiceSide | null>(null)
  const [state, setState] = useState<'idle' | 'wait' | 'error'>('idle')
  const result = useRef<HTMLDivElement>(null)
  // A card written in the other language is dropped.
  useEffect(() => {
    setCard(null)
    setSide(null)
    setState('idle')
  }, [lang])
  useEffect(() => {
    if (card) result.current?.focus()
  }, [card, side])

  const forge = async () => {
    setState('wait')
    setCard(null)
    setSide(null)
    try {
      setCard(await post({ mode: 'forge', idea, lang }, parseForged))
      setState('idle')
    } catch {
      setState('error')
    }
  }
  const chosen = card && side ? (side === 'help' ? card.helpful : card.harmful) : null

  return (
    <main>
      <div className="scroll forge">
        <h1 tabIndex={-1} ref={headingRef}>
          {c.title}
        </h1>
        <p>{c.intro}</p>
        {enabled === false ? (
          <p className="panel">{c.off}</p>
        ) : (
          <form
            className="panel"
            onSubmit={(e) => {
              e.preventDefault()
              if (idea.trim().length >= 3 && state !== 'wait') void forge()
            }}
          >
            <label htmlFor="idea">{c.label}</label>
            <input id="idea" value={idea} maxLength={IDEA_MAX} placeholder={c.placeholder} onChange={(e) => setIdea(e.target.value)} autoComplete="off" />
            <div className="ideas">
              {c.ideas.map((i) => (
                <button key={i} type="button" onClick={() => setIdea(i)}>
                  {i}
                </button>
              ))}
            </div>
            <button type="submit" className="chunky help wide" disabled={idea.trim().length < 3 || state === 'wait'}>
              {c.go}
            </button>
            <p className="hint">{c.notice}</p>
          </form>
        )}
        <div role="status">
          {state === 'wait' ? <p className="forging">⚒️ {c.wait}</p> : null}
          {state === 'error' ? <p className="panel">{c.error}</p> : null}
          {card?.refused ? <p className="panel">{c.refused}</p> : null}
        </div>
        {card && !card.refused ? (
          <div className={`forged ${side ?? ''}`} ref={result} tabIndex={-1}>
            <p className="ribbon">{c.ai}</p>
            <p className="bigemoji" aria-hidden="true">
              {card.emoji}
            </p>
            <h2>{card.title}</h2>
            <p>{card.pitch}</p>
            <p className="dilemma">{card.dilemma}</p>
            <div className="choices">
              <button type="button" className="chunky harm" aria-pressed={side === 'harm'} onClick={() => setSide('harm')}>
                {s.harm}
              </button>
              <button type="button" className="chunky help" aria-pressed={side === 'help'} onClick={() => setSide('help')}>
                {s.help}
              </button>
            </div>
            {chosen ? (
              <div key={side} className="outcome">
                <ul className="moments">
                  {chosen.moments.map((m, i) => (
                    <li key={m} className="panel pop" style={{ animationDelay: `${i * 0.3}s` }}>
                      {m}
                    </li>
                  ))}
                </ul>
                <div className="panel prediction">
                  <p>{chosen.prediction}</p>
                </div>
                <p className="changes">{describeEffects(content, lang, s, chosen.effects)}</p>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </main>
  )
}

export function FrontPage({ content, lang, choices }: { content: Content; lang: Lang; choices: Choices }) {
  const c = COPY[lang]
  const enabled = useAiEnabled()
  const [page, setPage] = useState<Journal | null>(null)
  const [state, setState] = useState<'idle' | 'wait' | 'error'>('idle')
  useEffect(() => setPage(null), [lang])
  if (!enabled) return null
  const print = async () => {
    setState('wait')
    try {
      const picks = content.innovations.flatMap((i) => (choices[i.id] ? [{ year: i.year, side: choices[i.id]!.side }] : []))
      setPage(await post({ mode: 'journal', lang, choices: picks }, parseJournal))
      setState('idle')
    } catch {
      setState('error')
    }
  }
  return (
    <section className="frontpage">
      {!page ? (
        <>
          <button type="button" className="chunky help wide" disabled={state === 'wait'} onClick={() => void print()}>
            🗞️ {state === 'wait' ? c.frontWait : c.front}
          </button>
          <p className="hint">{c.notice}</p>
        </>
      ) : null}
      <div role="status">{state === 'error' ? <p className="panel">{c.error}</p> : null}</div>
      {page ? (
        <article className="newspaper" aria-label={c.paper}>
          <p className="masthead">{c.paper}</p>
          <p className="ribbon">{c.ai}</p>
          <h2>{page.headline}</h2>
          <p className="subhead">{page.subhead}</p>
          <div className="columns">
            {page.articles.map((a) => (
              <div key={a.title}>
                <h3>{a.title}</h3>
                <p>{a.body}</p>
              </div>
            ))}
          </div>
          <blockquote>{page.quote}</blockquote>
        </article>
      ) : null}
    </section>
  )
}
