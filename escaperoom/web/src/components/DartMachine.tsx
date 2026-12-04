import { useState } from 'react'
import { useI18n } from '../i18n/I18n'
import { AIM_MAX, AIM_MIN, TARGET, ZONE, aimSide, dartMinutes, startAim } from '../machines/dart'

interface Props {
  /** Random source for the wind, replaceable in tests. */
  rng?: () => number
  onImpact?: (minutes: number) => void
}

export function DartMachine({ rng, onImpact }: Props) {
  const { t } = useI18n()
  const [aim, setAim] = useState(() => startAim(rng))
  const [minutes, setMinutes] = useState<number | null>(null)
  const side = aimSide(aim)
  const sideText = side === 'left' ? t('dartLeft') : side === 'right' ? t('dartRight') : t('dartZone')

  const fire = () => {
    const m = dartMinutes(aim)
    setMinutes(m)
    onImpact?.(m)
  }

  return (
    <div className="machine" role="group" aria-labelledby="dart-title">
      <strong id="dart-title">{t('dartTitle')}</strong>
      <p className="src">{t('dartHelp')}</p>
      <div className="bar" aria-hidden="true">
        <div className="zone" style={{ left: `${TARGET - ZONE}%`, width: `${2 * ZONE}%` }} />
        <div className="mark" style={{ left: `${aim}%` }} />
      </div>
      <label htmlFor="dart-aim">{t('dartAim')}</label>
      <input
        id="dart-aim"
        type="range"
        min={AIM_MIN}
        max={AIM_MAX}
        step={1}
        value={aim}
        aria-valuetext={t('dartAimValue', { aim, side: sideText })}
        onChange={(e) => setAim(Number(e.target.value))}
      />
      <button type="button" className="btn" onClick={fire}>
        {t('dartFire')}
      </button>
      <p role="status" className="dres">
        {minutes === null ? '' : t('dartResult', { minutes })}
      </p>
    </div>
  )
}
