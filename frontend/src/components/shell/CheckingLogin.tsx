import { t } from '../../i18n'
import { LogoMark } from './Logo'

export function CheckingLogin() {
  return (
    <div role="status" className="grid min-h-screen place-items-center">
      <span className="flex items-center gap-3 text-ink-3">
        <LogoMark className="animate-shimmer" />
        {t('account.checking')}
      </span>
    </div>
  )
}
