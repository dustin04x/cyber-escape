import { useI18n } from '../i18n/I18n'
import type { Kind } from '../content/types'

// Real or fiction is always written, never shown by colour alone.
export function Badge({ kind, short = false }: { kind: Kind; short?: boolean }) {
  const { t } = useI18n()
  const text = kind === 'real' ? t('badgeReal') : short ? t('badgeFictionShort') : t('badgeFiction')
  return <span className={kind === 'real' ? 'badge' : 'badge fic'}>{text}</span>
}
