import type { Invention } from '../code'
import { useI18n } from '../i18n/I18n'
import { inventionName } from '../machines/atelier'

const GROUND = ['#2f8f7a', '#fff6d8', '#c9743a'] as const
const INK = '#070d2b'

// A generated plaque. Material sets the colour, gesture the central drawing, need the corner sign.
// Every one of the 27 combinations draws something different.
export function InventionPlaque({ invention, size = 120 }: { invention: Invention; size?: number }) {
  const { lang, t } = useI18n()
  const [m, g, n] = invention
  const name = inventionName(lang, invention)
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={`${name}, ${t('badgeFictionShort')}`} focusable="false">
      <rect x="3" y="3" width="114" height="114" rx="14" fill={GROUND[m]} stroke={INK} strokeWidth="3" />
      {g === 0 ? (
        <>
          <path d="M22 88 L60 24 L98 88 Z" fill="none" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <path d="M60 24 L60 88" stroke={INK} strokeWidth="4" strokeDasharray="6 5" />
        </>
      ) : g === 1 ? (
        <>
          <polyline points="18,44 38,30 58,44 78,30 98,44" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="18,62 38,48 58,62 78,48 98,62" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="18,80 38,66 58,80 78,66 98,80" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <path d="M30 70 A30 30 0 0 1 90 70" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <path d="M42 70 A18 18 0 0 1 78 70" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <circle cx="60" cy="78" r="7" fill={INK} />
        </>
      )}
      {n === 0 ? (
        <g fill="#2a7fff" stroke={INK} strokeWidth="2">
          <path d="M88 84 q8 12 0 16 q-8 -4 0 -16 Z" />
          <path d="M72 92 q6 9 0 12 q-6 -3 0 -12 Z" />
          <path d="M100 94 q6 9 0 12 q-6 -3 0 -12 Z" />
        </g>
      ) : n === 1 ? (
        <g stroke={INK} strokeWidth="2">
          <circle cx="92" cy="96" r="8" fill="#f7d774" />
          <path d="M92 80 V84 M92 108 V112 M76 96 H80 M104 96 H108 M81 85 L84 88 M100 104 L103 107 M103 85 L100 88 M84 104 L81 107" strokeWidth="3" strokeLinecap="round" />
        </g>
      ) : (
        <g fill="#7ee0c3" stroke={INK} strokeWidth="2">
          <rect x="82" y="92" width="22" height="8" rx="3" transform="rotate(45 93 96)" />
          <rect x="82" y="92" width="22" height="8" rx="3" transform="rotate(-45 93 96)" />
        </g>
      )}
    </svg>
  )
}
