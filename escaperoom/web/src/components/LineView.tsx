import { useI18n } from '../i18n/I18n'
import type { Line } from '../services/api'
import type { Key } from '../i18n/dict'

const TAG: Record<Line['source'], Key> = { ai: 'tagAi', mock: 'tagMock', prewritten: 'tagPrewritten' }

/** Every agent line carries its trust mark and says who wrote it, in words. */
export function LineView({ line, who }: { line: Line; who?: string }) {
  const { t } = useI18n()
  const mark =
    line.mark === 'clear'
      ? t('markClear', { source: line.sourceLabel ?? '' })
      : line.mark === 'imagined'
        ? t('markImagined')
        : line.mark === 'blurry'
          ? t('markBlurry')
          : ''
  return (
    <div className="line">
      <p>
        {who ? <strong>{who} </strong> : null}
        {/* Text only: model output is never inserted as markup. */}
        <span className="linetext">{line.text}</span>
      </p>
      <p className="src">
        {[mark, t(TAG[line.source])].filter(Boolean).join(' · ')}
        {line.reason === 'rate_limited' ? ` · ${t('rateLimited')}` : line.reason === 'resting' || line.reason === 'quota' ? ` · ${t('resting')}` : ''}
      </p>
    </div>
  )
}
