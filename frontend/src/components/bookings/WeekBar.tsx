import { ChevronLeft, ChevronRight } from 'lucide-react'

import { locale, t } from '../../i18n'
import { addDays, formatDay, weekOf } from '../../lib/days'
import { Button, IconButton, cx } from '../ui'

/** Seven days to choose from, each saying in a word how busy it is. */
export function WeekBar({ day, today, note, onDay }: { day: string; today: string; note: (day: string) => { long: string; short: string }; onDay: (day: string) => void }) {
  const week = weekOf(day)
  return (
    <div className="mb-5">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <IconButton label={t('bookings.weekBefore')} onClick={() => onDay(addDays(day, -7))}>
          <ChevronLeft aria-hidden className="size-4 rtl:rotate-180" />
        </IconButton>
        <IconButton label={t('bookings.weekAfter')} onClick={() => onDay(addDays(day, 7))}>
          <ChevronRight aria-hidden className="size-4 rtl:rotate-180" />
        </IconButton>
        <strong aria-live="polite" className="font-display text-lg">
          {weekName(week)}
        </strong>
        <Button variant="secondary" disabled={day === today} onClick={() => onDay(today)}>
          {t('common.today')}
        </Button>
      </div>
      <div role="group" aria-label={t('bookings.days')} className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {week.map((item) => {
          const on = item === day
          const { long, short } = note(item)
          return (
            <button
              key={item}
              type="button"
              aria-pressed={on}
              onClick={() => onDay(item)}
              className={cx(
                'min-w-0 rounded-2xl border px-0.5 py-2.5 text-center transition-colors',
                on ? 'border-night bg-night text-white' : 'border-line-strong bg-surface hover:border-ink-3',
              )}
            >
              <span className={cx('block text-[12.5px]', item === today && !on && 'font-bold text-link')}>{formatDay(item, { weekday: 'short' })}</span>
              <span className="block font-display text-[22px] leading-tight font-bold">{formatDay(item, { day: 'numeric' })}</span>
              <span className={cx('block truncate text-[12.5px]', on ? 'text-white/80' : 'text-ink-3')}>
                <span className="max-sm:hidden">{long}</span>
                <span aria-hidden className="sm:hidden">
                  {short}
                </span>
                <span className="sr-only sm:hidden">{long}</span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** "21 – 27 December", in the order the reader's language uses. */
function weekName(week: string[]): string {
  const [from, to] = [week[0], week[6]].map((day) => new Date(`${day}T00:00:00Z`))
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' }).formatRange(from, to)
}
