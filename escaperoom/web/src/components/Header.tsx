import { useI18n } from '../i18n/I18n'
import { Lune } from './Lune'
import { formatClock } from '../useStopwatch'
import { useSound } from '../sound/SoundProvider'

interface Props {
  seconds: number
  easy: boolean
  onEasy: () => void
}

export function Header({ seconds, easy, onEasy }: Props) {
  const { lang, setLang, t } = useI18n()
  const { enabled: sound, toggle: onSound } = useSound()
  const next = lang === 'fr' ? 'en' : 'fr'
  return (
    <header className="topbar">
      <Lune size={34} />
      <h1>{t('name')}</h1>
      <span className="watch" role="timer" aria-label={t('watchLabel')}>
        {formatClock(seconds)}
      </span>
      <button type="button" className="tog" aria-pressed={easy} onClick={onEasy}>
        {t('easy')}
      </button>
      <button type="button" className="tog" aria-pressed={sound} onClick={onSound}>
        {sound ? t('soundOn') : t('soundOff')}
      </button>
      <button type="button" className="tog" lang={next} aria-label={t('langSwitchLabel')} onClick={() => setLang(next)}>
        {t('langSwitchShort')}
      </button>
    </header>
  )
}
