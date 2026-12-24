import { t, tn } from '../../i18n'
import type { Booking } from '../../api/operations'
import { takenOn } from '../../lib/calendar'
import type { Config, Resource } from '../../lib/catalog'
import { formatDay, weekOf } from '../../lib/days'
import { cx } from '../ui'

export type Night = { resourceId: string; day: string }

/** How many of each room are free on each night of the week. */
export function NightGrid({ config, bookings, chosen, today, onChoose }: { config: Config; bookings: Booking[]; chosen: Night; today: string; onChoose: (night: Night) => void }) {
  const week = weekOf(chosen.day)
  return (
    <div className="overflow-x-auto p-3">
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th scope="col" className="p-2 text-start text-[13px] font-semibold text-ink-3">
              {t('bookings.room')}
            </th>
            {week.map((day) => (
              <th key={day} scope="col" className="px-3 py-2 text-start font-semibold">
                <span className={cx('block text-[12.5px]', day === today ? 'font-bold text-link' : 'text-ink-3')}>{day === today ? t('common.today') : formatDay(day, { weekday: 'short' })}</span>
                <span className="font-display text-xl font-bold">{formatDay(day, { day: 'numeric' })}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {config.resources.map((resource) => (
            <tr key={resource.id}>
              <th scope="row" className="min-w-[110px] p-2 text-start font-semibold">
                {resource.name}
                <span className="block text-[13px] font-medium text-ink-3">{tn('bookings.roomsOf', resource.quantity)}</span>
              </th>
              {week.map((day) => {
                const on = resource.id === chosen.resourceId && day === chosen.day
                return (
                  <td key={day} className="p-1">
                    <button
                      type="button"
                      aria-pressed={on}
                      aria-label={`${resource.name}, ${formatDay(day)}: ${leftWord(resource, takenOn(day, resource, bookings, config.timezone))}`}
                      onClick={() => onChoose({ resourceId: resource.id, day })}
                      className={cx('block min-h-[76px] w-full min-w-[86px] rounded-xl border px-2.5 py-2 text-start transition-colors', on ? 'border-link bg-brand-soft outline-2 -outline-offset-2 outline-link' : 'border-line hover:border-ink-3')}
                    >
                      <RoomBar resource={resource} taken={takenOn(day, resource, bookings, config.timezone)} />
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function leftWord(resource: Resource, taken: number): string {
  const free = resource.quantity - taken
  return free > 0 ? tn('bookings.left', free) : t('bookings.full')
}

/** "12 free" over a bar that fills up as rooms are taken. */
export function RoomBar({ resource, taken, big = false }: { resource: Resource; taken: number; big?: boolean }) {
  const full = taken >= resource.quantity
  return (
    <>
      <span className={cx('block font-display leading-tight font-bold whitespace-nowrap', big ? 'text-[36px]' : 'text-lg', full && 'text-bad')}>{leftWord(resource, taken)}</span>
      <span aria-hidden className={cx('mt-3 block overflow-hidden rounded-full bg-line', big ? 'h-3' : 'h-2')}>
        <span className={cx('block h-full rounded-full transition-[width] duration-300', full ? 'bg-bad-fill' : 'bg-brand')} style={{ width: `${Math.min(100, (taken / resource.quantity) * 100)}%` }} />
      </span>
    </>
  )
}
