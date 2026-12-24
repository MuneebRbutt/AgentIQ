import { Check, Monitor, Moon, Sun } from 'lucide-react'
import type { ReactNode } from 'react'

import { t } from '../../i18n'
import { useTheme, type ThemeChoice } from '../../lib/theme'
import { Popover, cx } from '../ui'

const OPTIONS: { value: ThemeChoice; label: string; icon: ReactNode }[] = [
  { value: 'light', label: t('theme.light'), icon: <Sun aria-hidden className="size-4" /> },
  { value: 'dark', label: t('theme.dark'), icon: <Moon aria-hidden className="size-4" /> },
  { value: 'system', label: t('theme.system'), icon: <Monitor aria-hidden className="size-4" /> },
]

export function ThemeToggle() {
  const { choice, choose } = useTheme()
  const current = OPTIONS.find((option) => option.value === choice) ?? OPTIONS[2]
  return (
    <Popover
      label={t('theme.current', { choice: current.label })}
      triggerClassName="grid size-9 place-items-center rounded-lg text-ink-2 hover:bg-surface-2 hover:text-ink"
      className="w-48"
      trigger={current.icon}
    >
      {(close) => (
        <div role="menu" aria-label={t('theme.title')}>
          {OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              role="menuitemradio"
              aria-checked={option.value === choice}
              onClick={() => {
                choose(option.value)
                close()
              }}
              className={cx('flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] hover:bg-surface-2', option.value === choice ? 'text-ink' : 'text-ink-2')}
            >
              {option.icon}
              {option.label}
              {option.value === choice && <Check aria-hidden className="ms-auto size-4 text-brand" />}
            </button>
          ))}
        </div>
      )}
    </Popover>
  )
}
