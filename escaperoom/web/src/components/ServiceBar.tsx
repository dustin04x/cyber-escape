import { useI18n } from '../i18n/I18n'
import { useServices } from '../services/Services'

// The two consent switches, both off at first, and the two status pills.
export function ServiceBar() {
  const { t } = useI18n()
  const { status, aiOn, setAiOn, memoryOn, setMemoryOn } = useServices()
  const aiUp = status.ai === 'live'
  const dataUp = status.data === 'live'
  return (
    <div className="services noprint">
      <div className="row">
        <button type="button" className="tog" aria-pressed={aiOn} disabled={!aiUp} aria-describedby="ai-note" onClick={() => setAiOn(!aiOn)}>
          {aiOn ? t('aiOn') : t('aiOff')}
        </button>
        <span className={aiUp ? 'pill up' : 'pill'}>{aiUp ? t(status.simulated ? 'pillSimulated' : 'pillLive') : t('pillPrewritten')}</span>
        <button type="button" className="tog" aria-pressed={memoryOn} disabled={!dataUp} aria-describedby="memory-note" onClick={() => setMemoryOn(!memoryOn)}>
          {memoryOn ? t('memoryOn') : t('memoryOff')}
        </button>
        <span className={dataUp ? 'pill up' : 'pill'}>
          {dataUp ? t('pillMemoryLive') : status.data === 'readonly' ? t('pillReadOnly') : t('pillMemoryLocal')}
        </span>
      </div>
      <div role="status">
        <p id="ai-note" className="src">
          {aiOn ? t('aiNotice') : aiUp ? '' : t('resting')}
        </p>
        <p id="memory-note" className="src">
          {memoryOn ? t('memoryNotice') : dataUp ? '' : status.data === 'readonly' ? t('roomReadOnly') : t('memoryLocalNote')}
        </p>
      </div>
    </div>
  )
}
