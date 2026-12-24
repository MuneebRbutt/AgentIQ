import { Link } from 'react-router'

import type { Booking } from '../../api/operations'
import { t, tn } from '../../i18n'
import { openRanges, rangeOn, shownRanges, sideBySide, type Range } from '../../lib/calendar'
import { laneColor, lengthOf, resourcesFor, serviceName, type Config } from '../../lib/catalog'
import { clock } from '../../lib/days'
import { at } from '../../lib/nav'
import { LINK, cx } from '../ui'

const GAP = 44 // the height of a closed part, whatever its length

/** One day, one column for each doctor, table or room. A booking is as tall as it is long,
 *  so free time is simply the empty part (FR-08-03). */
export function DayCalendar({
  profileId,
  config,
  day,
  bookings,
  chosenId,
  now,
  onChoose,
}: {
  profileId: string
  config: Config
  day: string
  bookings: Booking[]
  chosenId: string | undefined
  /** Minutes since the day began, when the day is today. */
  now: number | null
  onChoose: (id: string) => void
}) {
  const ranges = shownRanges(
    openRanges(config, day),
    bookings.map((booking) => rangeOn(day, booking, config.timezone)),
  )
  if (ranges.length === 0) {
    return (
      <p className="px-6 py-14 text-center text-ink-2">
        {t('bookings.closedAllDay')}{' '}
        <Link to={at(profileId, 'setup', 'hours')} className={LINK}>
          {t('bookings.changeHours')}
        </Link>
      </p>
    )
  }

  // The shortest visit still has to fit its words; long ones may be drawn smaller.
  const lengths = config.services.filter((service) => resourcesFor(config, service.id).length > 0).map((service) => lengthOf(config, service.id))
  const scale = Math.min(2.4, Math.max(0.95, 26 / Math.min(...lengths)))
  const tops = ranges.map((_, index) => ranges.slice(0, index).reduce((sum, [from, to]) => sum + (to - from) * scale + GAP, 0))
  const last = ranges[ranges.length - 1]
  const height = tops[tops.length - 1] + (last[1] - last[0]) * scale
  /** Where a minute of the day is drawn: to scale while open, squeezed while closed, and
   *  null before opening or after closing. */
  function y(minute: number): number | null {
    const index = ranges.findIndex(([, to]) => minute <= to)
    if (index < 0) return null
    const [opens] = ranges[index]
    if (minute >= opens) return tops[index] + (minute - opens) * scale
    if (index === 0) return null
    const closed = ranges[index - 1][1]
    return tops[index] - GAP + ((minute - closed) / (opens - closed)) * GAP
  }

  const nowY = now === null ? null : y(now)
  const removed = bookings.filter((booking) => !config.resources.some((resource) => resource.id === booking.resource_id))
  const columns = [
    ...config.resources.map((resource) => ({ id: resource.id, name: resource.name, items: bookings.filter((booking) => booking.resource_id === resource.id) })),
    ...(removed.length > 0 ? [{ id: '', name: t('bookings.removedResource'), items: removed }] : []),
  ]

  return (
    <div role="region" aria-label={t('bookings.calendar')} tabIndex={0} className="overflow-x-auto rounded-2xl">
      <div style={{ minWidth: 70 + columns.length * 150 }}>
        <div className="flex border-b border-line py-4 ps-[70px] pe-4">
          {columns.map((column) => (
            <div key={column.id} className="min-w-0 flex-1 px-1.5">
              <h3 className="flex items-center gap-2 font-sans text-sm font-bold">
                <span aria-hidden className={cx('size-3 shrink-0 rounded', laneColor(config, column.id))} />
                <span className="truncate">{column.name}</span>
              </h3>
              <p className="text-[13px] text-ink-3">{column.items.length ? tn('bookings.booked', column.items.length) : t('bookings.freeAllDay')}</p>
            </div>
          ))}
        </div>
        <div className="px-4 py-6">
          <div className="relative" style={{ height }}>
            {ranges.flatMap((range, index) =>
              hoursIn(range).map((minute) => (
                <div key={minute} className="absolute inset-x-0 border-t border-line" style={{ top: tops[index] + (minute - range[0]) * scale }}>
                  {/* The red "now" label takes the place of an hour it would cover. */}
                  {(nowY === null || Math.abs(nowY - tops[index] - (minute - range[0]) * scale) > 18) && (
                    <span className="absolute inset-s-0 -top-[9px] w-[52px] bg-surface font-mono text-xs text-ink-3">{clock(minute)}</span>
                  )}
                </div>
              )),
            )}
            {ranges.slice(1).map(([opens], index) => (
              <p
                key={opens}
                className="absolute inset-s-[52px] inset-e-0 grid place-items-center rounded-lg bg-surface-3 text-[13px] font-semibold text-ink-2"
                style={{ top: tops[index + 1] - GAP + 1, height: GAP - 1 }}
              >
                {t('bookings.closedFrom', { from: clock(ranges[index][1]), to: clock(opens) })}
              </p>
            ))}
            <div className="absolute inset-y-0 inset-s-[52px] inset-e-0 flex">
              {columns.map((column) => (
                <ul key={column.id} aria-label={column.name} className="relative min-w-0 flex-1">
                  {sideBySide(column.items.map((item) => ({ item, range: rangeOn(day, item, config.timezone) }))).map(({ item, range, lane, lanes }) => (
                    <li
                      key={item.id}
                      className="absolute px-px"
                      style={{
                        top: y(range[0]) ?? 0,
                        height: Math.max(22, (range[1] - range[0]) * scale - 2),
                        insetInlineStart: `calc(6px + (100% - 12px) * ${lane / lanes})`,
                        width: `calc((100% - 12px) / ${lanes})`,
                      }}
                    >
                      <button
                        type="button"
                        aria-pressed={item.id === chosenId}
                        onClick={() => onChoose(item.id)}
                        title={`${clock(range[0])} ${item.customer.name}, ${serviceName(config, item.service_id)}`}
                        className={cx(
                          'flex size-full items-start gap-1.5 overflow-hidden rounded-[7px] px-2 pt-[3px] text-start text-[13px] leading-tight whitespace-nowrap text-white outline-offset-2',
                          laneColor(config, item.resource_id),
                          item.id === chosenId && 'z-10 ring-2 ring-surface outline-3 outline-ink',
                        )}
                      >
                        <strong className="tabular-nums">{clock(range[0])}</strong>
                        <span className="truncate">
                          {item.customer.name}
                          {lanes === 1 && ` · ${serviceName(config, item.service_id)}`}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
            {now !== null && nowY !== null && (
              <div className="pointer-events-none absolute inset-x-0 border-t-2 border-bad-fill" style={{ top: nowY }}>
                <span className="absolute -inset-s-1 -top-[11px] rounded-md bg-bad-fill px-1.5 font-mono text-xs font-bold text-white">{t('bookings.now', { time: clock(now) })}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Every full hour of an opening, and its closing time. */
function hoursIn([from, to]: Range): number[] {
  const hours: number[] = []
  for (let minute = Math.ceil(from / 60) * 60; minute < to; minute += 60) hours.push(minute)
  // A closing time just after a full hour would print over it.
  if (hours.length > 0 && to - hours[hours.length - 1] < 15) hours.pop()
  return [...hours, to]
}
