import { LayoutGrid, LogOut } from 'lucide-react'
import { Link } from 'react-router'

import { useAuth } from '../../api/auth-context'
import { t } from '../../i18n'
import { initials } from '../../lib/format'
import { Popover } from '../ui'

export function OperatorMenu() {
  const { operator, logout } = useAuth()
  if (!operator) return null
  return (
    <Popover
      label={t('account.yours')}
      triggerClassName="flex h-9 items-center gap-2 rounded-lg pe-2 ps-1 hover:bg-surface-2"
      trigger={
        <>
          <span aria-hidden className="grid size-7 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand-ink dark:text-brand">
            {initials(operator.full_name)}
          </span>
          <span className="hidden text-[13px] font-medium text-ink sm:inline">{operator.full_name}</span>
        </>
      }
    >
      {(close) => (
        <div role="menu" aria-label={t('account.menu')}>
          <div className="border-b border-line px-2.5 pt-1.5 pb-2.5">
            <p className="text-[13px] font-medium text-ink">{operator.full_name}</p>
            <p className="truncate text-xs text-ink-3">{operator.email}</p>
          </div>
          <Link role="menuitem" to="/app" onClick={close} className="mt-1 flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] text-ink-2 hover:bg-surface-2 hover:text-ink">
            <LayoutGrid aria-hidden className="size-4" />
            {t('profiles.all')}
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close()
              void logout()
            }}
            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] text-ink-2 hover:bg-surface-2 hover:text-ink"
          >
            <LogOut aria-hidden className="size-4" />
            {t('account.logOut')}
          </button>
        </div>
      )}
    </Popover>
  )
}
