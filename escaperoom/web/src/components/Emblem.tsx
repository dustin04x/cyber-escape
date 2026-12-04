import type { ReactNode } from 'react'
import type { ExhibitId } from '../content/types'

// One original line drawing per exhibit. Strokes use currentColor; .spark parts take the accent.
const ART: Record<ExhibitId, ReactNode> = {
  crispr: (
    <>
      <path d="M20 8c0 16 24 16 24 32S20 52 20 58M44 8c0 16-24 16-24 32s24 12 24 18" />
      <path d="M24 14h16M25 33h14M24 52h16" />
      <path className="spark" d="M6 22l14 9M6 38l14-9" />
    </>
  ),
  philae: (
    <>
      <path d="M12 44c2-9 12-8 17-14s15-4 20 4 2 20-12 22-27-3-25-12z" />
      <path className="spark" d="M30 8h12v9H30zM33 17l-5 9M39 17l5 9M36 17v8" />
      <path d="M52 20l8-8M55 30h7M45 12l3-8" />
    </>
  ),
  paris: (
    <>
      <circle cx="32" cy="32" r="24" />
      <path d="M8 32h48M32 8c-14 14-14 34 0 48M32 8c14 14 14 34 0 48" />
      <path className="spark" d="M32 44c0-14 8-22 20-22 0 14-8 22-20 22zM32 44l12-13" />
    </>
  ),
  ligo: (
    <>
      <circle className="spark" cx="25" cy="32" r="5" />
      <circle className="spark" cx="40" cy="32" r="3.5" />
      <ellipse cx="32" cy="32" rx="18" ry="11" />
      <ellipse cx="32" cy="32" rx="25" ry="18" />
      <ellipse cx="32" cy="32" rx="30" ry="25" strokeDasharray="4 5" />
    </>
  ),
  mrna: (
    <>
      <path d="M32 6l22 9v16c0 14-10 23-22 27-12-4-22-13-22-27V15z" />
      <path className="spark" d="M18 34q5-12 10 0t10 0 9-3M22 31v-7M28 34v8M34 30v-8M39 34v8" />
    </>
  ),
  dart: (
    <>
      <path d="M34 22l11-6 12 7 1 14-10 9-12-3-6-11z" />
      <circle cx="46" cy="27" r="3" />
      <path className="spark" d="M6 56l22-20M28 36l-11 1M28 36l-1 11M6 46l7-6M16 58l6-6" />
    </>
  ),
  boulangeries: (
    <>
      <path d="M8 44c0-12 11-18 24-18s24 6 24 18c0 6-4 8-8 8H16c-4 0-8-2-8-8z" />
      <path d="M20 31l5 11M31 28l5 12M42 31l4 9" />
      <path className="spark" d="M20 20q-5-6 0-12M32 20q-5-6 0-12M44 20q-5-6 0-12" />
    </>
  ),
  parapluie: (
    <>
      <path d="M6 30C8 15 19 8 32 8s24 7 26 22c-5-5-12-5-17 0-5-5-13-5-18 0-5-5-12-5-17 0z" />
      <path d="M32 30v22c0 7-10 7-10 0M32 8V4" />
      <path className="spark" d="M14 38l-2 7M48 38l-2 7M56 46l-2 7M42 50l-2 7" />
    </>
  ),
  lavoirs: (
    <>
      <path d="M8 24L32 8l24 16M13 22v20M51 22v20" />
      <path d="M6 42h52l-5 14H11z" />
      <path className="spark" d="M13 48q5-4 10 0t10 0 10 0 9 0M32 20c6 8 6 13 0 13s-6-5 0-13z" />
    </>
  ),
  fil: (
    <>
      <path d="M16 12h24M16 46h24M20 12v34M36 12v34" />
      <path d="M20 20l16 5M20 27l16 5M20 34l16 5" />
      <path className="spark" d="M36 40c18 2 22 8 14 12s-24-2-30 6M52 12l6-6M50 20h9" />
    </>
  ),
  gestes: (
    <>
      <path d="M22 56c-4-6-12-14-12-19 0-4 5-4 8 0l4 4V15c0-5 6-5 6 0v15-20c0-5 6-5 6 0v20-17c0-5 6-5 6 0v18-11c0-5 6-5 6 0v20c0 8-4 12-6 16z" />
      <path className="spark" d="M52 8l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM10 10l1 4 4 1-4 1-1 4-1-4-4-1 4-1z" />
    </>
  ),
  musee: (
    <>
      <path d="M8 54h48M12 48h40M16 48V28M27 48V28M37 48V28M48 48V28M10 28h44L32 16z" />
      <path className="spark" d="M38 2a9 9 0 1 0 9 12 7 7 0 0 1-9-12z" />
    </>
  ),
}

export function Emblem({ id }: { id: ExhibitId }) {
  return (
    <svg className="emblem" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {ART[id]}
    </svg>
  )
}
