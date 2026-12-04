import { useI18n } from '../i18n/I18n'
import type { Key } from '../i18n/dict'
import { TOURS, TOUR_IDS, type TourId } from '../content/tours'

const LABEL: Record<TourId, Key> = { express: 'tourExpress', ciel: 'tourSky', cachee: 'tourHidden' }
export const TOUR_NAME: Record<TourId, Key> = { express: 'tourNameExpress', ciel: 'tourNameSky', cachee: 'tourNameHidden' }

interface Props {
  active: TourId | null
  onStart: (id: TourId) => void
  onFree: () => void
}

export function TourBar({ active, onStart, onFree }: Props) {
  const { t } = useI18n()
  return (
    <div className="tourbar" role="group" aria-label={t('toursLabel')}>
      <span>{t('toursLabel')} :</span>
      {TOUR_IDS.map((id) => (
        <button key={id} type="button" className="tog" aria-pressed={active === id} onClick={() => onStart(id)}>
          {t(LABEL[id], { n: TOURS[id].stops.length })}
        </button>
      ))}
      <button type="button" className="tog" aria-pressed={active === null} onClick={onFree}>
        {t('tourFree')}
      </button>
    </div>
  )
}
