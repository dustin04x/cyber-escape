// What the AI features exchange. Model output is untrusted: every field is checked and cut to size.
import { GAUGE_IDS, type Effects } from '../game/content'

export const IDEA_MAX = 80

export interface Side {
  moments: string[]
  prediction: string
  effects: Effects
}
export interface Forged {
  refused: boolean
  emoji: string
  title: string
  pitch: string
  dilemma: string
  helpful: Side
  harmful: Side
}
export interface Journal {
  headline: string
  subhead: string
  articles: { title: string; body: string }[]
  quote: string
}

type Obj = Record<string, unknown>
const obj = (v: unknown): Obj => (typeof v === 'object' && v !== null ? (v as Obj) : {})
const text = (v: unknown, max: number): string => {
  if (typeof v !== 'string' || !v.trim()) throw new Error('missing text')
  return v.trim().slice(0, max)
}
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])

function side(v: unknown): Side {
  const s = obj(v)
  const effects: Effects = {}
  for (const g of GAUGE_IDS) {
    const n = Number(obj(s.effects)[g])
    if (Number.isFinite(n)) effects[g] = Math.max(-3, Math.min(3, Math.round(n)))
  }
  const moments = list(s.moments).slice(0, 2).map((m) => text(m, 160))
  if (moments.length === 0) throw new Error('missing moments')
  return { moments, prediction: text(s.prediction, 220), effects }
}

export function parseForged(raw: unknown): Forged {
  const r = obj(raw)
  const empty: Side = { moments: [], prediction: '', effects: {} }
  if (r.refused === true) return { refused: true, emoji: '', title: '', pitch: '', dilemma: '', helpful: empty, harmful: empty }
  return {
    refused: false,
    emoji: typeof r.emoji === 'string' ? [...r.emoji.trim()].slice(0, 2).join('') : '💡',
    title: text(r.title, 70),
    pitch: text(r.pitch, 220),
    dilemma: text(r.dilemma, 100),
    helpful: side(r.helpful),
    harmful: side(r.harmful),
  }
}

export function parseJournal(raw: unknown): Journal {
  const r = obj(raw)
  const articles = list(r.articles).slice(0, 3).map((a) => ({ title: text(obj(a).title, 80), body: text(obj(a).body, 320) }))
  if (articles.length === 0) throw new Error('missing articles')
  return { headline: text(r.headline, 90), subhead: text(r.subhead, 180), articles, quote: text(r.quote, 200) }
}
