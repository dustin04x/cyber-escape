// One tidy bar: home, language, display options, and the visitor's 2046.
import { useEffect, useRef, useState } from 'react'
import type { Lang } from '../i18n/dict'
import type { Strings } from './strings'
import { Icon } from './ui'

interface Option {
  label: string
  hint: string
  on: boolean
  toggle: () => void
}

export function TopBar({ s, lang, setLang, options, atEnd, atForge }: { atForge: boolean; s: Strings; lang: Lang; setLang: (lang: Lang) => void; options: Option[]; atEnd: boolean }) {
  const [open, setOpen] = useState(false)
  const menu = useRef<HTMLDivElement>(null)
  const gear = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent) {
        if (e.key !== 'Escape') return
        gear.current?.focus()
      } else if (menu.current?.contains(e.target as Node)) return
      setOpen(false)
    }
    window.addEventListener('keydown', close)
    window.addEventListener('pointerdown', close)
    return () => {
      window.removeEventListener('keydown', close)
      window.removeEventListener('pointerdown', close)
    }
  }, [open])
  return (
    <header className="top">
      <a className="brand" href="#/">
        <span className="mark" aria-hidden="true" />
        <span className="brandname">{s.name}</span>
      </a>
      <div className="lang" role="group" aria-label={s.languageLabel}>
        {(['fr', 'en'] as const).map((code) => (
          <button key={code} type="button" lang={code} aria-label={code === 'fr' ? 'FR, Français' : 'EN, English'} aria-pressed={lang === code} onClick={() => setLang(code)}>
            {code.toUpperCase()}
          </button>
        ))}
      </div>
      <div className="display" ref={menu}>
        <button type="button" ref={gear} className="gear" aria-label={s.settings} aria-expanded={open} onClick={() => setOpen(!open)}>
          <Icon name="gear" />
          <span className="wordy">{s.settings}</span>
        </button>
        {open ? (
          <div className="menu" role="group" aria-label={s.settings}>
            {options.map((o) => (
              <button key={o.label} type="button" className="option" aria-label={o.label} aria-description={o.hint} aria-pressed={o.on} onClick={o.toggle}>
                <span>
                  <b>{o.label}</b>
                  <small>{o.hint}</small>
                </span>
                <i className="switch" aria-hidden="true" />
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <a className="button forgelink" href="#/forge" aria-current={atForge ? 'page' : undefined}>
        <span aria-hidden="true">⚒️</span> {lang === 'fr' ? 'Forge IA' : 'AI forge'}
      </a>
      <a className="button cyberlink" href="/cyber-escape">
        <span aria-hidden="true">🔐</span> {lang === 'fr' ? 'Cyber Escape' : 'Cyber Escape'}
      </a>
      <a className="button mine" href="#/2046" aria-current={atEnd ? 'page' : undefined}>
        {s.my2046}
      </a>
    </header>
  )
}
