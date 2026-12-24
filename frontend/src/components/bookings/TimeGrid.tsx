import type { DayOption } from '../../api/operations'
import { t } from '../../i18n'
import { formatClock } from '../../lib/format'
import { cx } from '../ui'

/** Start times of a day as buttons. A taken one is crossed out, not hidden, so staff can
 *  tell a caller that a time exists but is gone. */
export function TimeGrid({
  options,
  resourceId,
  chosen,
  timeZone,
  onlyFree = false,
  onChoose,
}: {
  options: DayOption[]
  /** Free with this one; null means with anyone. */
  resourceId: string | null
  chosen: string | null
  timeZone: string
  onlyFree?: boolean
  onChoose: (start: string) => void
}) {
  const shown = onlyFree ? options.filter((option) => isFree(option, resourceId)) : options
  return (
    <div role="group" aria-label={t('bookings.times')} className="grid grid-cols-[repeat(auto-fill,minmax(76px,1fr))] gap-2">
      {shown.map((option) => {
        const free = isFree(option, resourceId)
        const on = free && option.starts_at === chosen
        return (
          <button
            key={option.starts_at}
            type="button"
            disabled={!free}
            aria-pressed={on}
            onClick={() => onChoose(option.starts_at)}
            className={cx(
              'min-h-11 rounded-xl border text-sm font-bold tabular-nums transition-colors',
              on && 'border-brand bg-brand text-on-brand',
              !on && free && 'border-line-strong bg-surface hover:border-ink-3',
              !free && 'cursor-not-allowed border-line bg-surface-3 text-ink-3 line-through',
            )}
          >
            {formatClock(option.starts_at, timeZone)}
          </button>
        )
      })}
    </div>
  )
}

function isFree(option: DayOption, resourceId: string | null): boolean {
  return option.available && (resourceId === null || option.resource_ids.includes(resourceId))
}
