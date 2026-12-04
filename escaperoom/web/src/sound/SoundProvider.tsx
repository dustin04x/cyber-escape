import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useI18n } from '../i18n/I18n'
import { CAPTION_KEY, SoundEngine, type ContextFactory, type SoundEvent } from './engine'

interface SoundApi {
  enabled: boolean
  toggle: () => void
  play: (event: SoundEvent) => void
  /** Text of the caption on show, empty when there is none. */
  caption: string
}

const SoundContext = createContext<SoundApi | null>(null)
const CAPTION_MS = 2200

type Caption = 'capChime' | 'capThud' | 'soundUnavailable'

export function SoundProvider({ factory, children }: { factory?: ContextFactory; children: ReactNode }) {
  const { t } = useI18n()
  const engine = useRef<SoundEngine | null>(null)
  engine.current ??= new SoundEngine(factory)
  const [enabled, setEnabled] = useState(false)
  const [caption, setCaption] = useState<Caption | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const show = useCallback((key: Caption) => {
    setCaption(key)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCaption(null), CAPTION_MS)
  }, [])

  const play = useCallback(
    (event: SoundEvent) => {
      const e = engine.current!
      if (!e.active) return
      e.play(event)
      const key = CAPTION_KEY[event]
      if (key) show(key)
    },
    [show],
  )

  const toggle = useCallback(() => {
    const e = engine.current!
    if (e.active) {
      e.disable()
      setEnabled(false)
      setCaption(null)
      return
    }
    try {
      e.enable()
      setEnabled(true)
      play('on')
    } catch {
      show('soundUnavailable')
    }
  }, [play, show])

  // A very soft tick each second while sound is on. No caption: it is background.
  useEffect(() => {
    if (!enabled) return
    const id = window.setInterval(() => engine.current?.play('tick'), 1000)
    return () => window.clearInterval(id)
  }, [enabled])

  useEffect(
    () => () => {
      window.clearTimeout(timer.current)
      engine.current?.disable()
    },
    [],
  )

  const text = caption ? t(caption) : ''
  const value = useMemo(() => ({ enabled, toggle, play, caption: text }), [enabled, toggle, play, text])
  return (
    <SoundContext.Provider value={value}>
      {children}
      <div className="cap" role="status" aria-label={t('captionsLabel')}>
        {text}
      </div>
    </SoundContext.Provider>
  )
}

export function useSound(): SoundApi {
  const value = useContext(SoundContext)
  if (!value) throw new Error('useSound must be used inside SoundProvider')
  return value
}
