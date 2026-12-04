import { useId } from 'react'

// Lune, the museum's guide: a round moon with a stopwatch crown. Original drawing.
export function Lune({ size = 140, label, className }: { size?: number; label?: string; className?: string }) {
  const id = useId()
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <defs>
        <radialGradient id={`${id}f`} cx="0.34" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#fff8d6" />
          <stop offset="0.45" stopColor="#f7d774" />
          <stop offset="1" stopColor="#b9862f" />
        </radialGradient>
      </defs>
      <rect x="42" y="6" width="16" height="12" rx="3" fill="#fff6d8" />
      <path d="M71 17l7 6" stroke="#fff6d8" strokeWidth="5" strokeLinecap="round" />
      <circle cx="50" cy="54" r="40" fill={`url(#${id}f)`} />
      <g fill="#8a5f1c" opacity="0.28">
        <circle cx="30" cy="72" r="7" />
        <circle cx="72" cy="73" r="5" />
        <circle cx="73" cy="35" r="6" />
        <circle cx="26" cy="38" r="3" />
        <circle cx="53" cy="84" r="3" />
      </g>
      <circle cx="38" cy="48" r="5" fill="#070d2b" />
      <circle cx="62" cy="48" r="5" fill="#070d2b" />
      <circle cx="39.8" cy="46" r="1.7" fill="#fff" />
      <circle cx="63.8" cy="46" r="1.7" fill="#fff" />
      <path d="M38 64q12 10 24 0" stroke="#070d2b" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  )
}
