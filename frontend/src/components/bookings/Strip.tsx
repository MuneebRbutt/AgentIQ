import type { Range } from '../../lib/calendar'
import { t } from '../../i18n'
import { cx } from '../ui'

export type StripLane = { id: string; name: string; taken: Range[] }
export type StripBlock = { lane: string; range: Range; label: string }

/** Time from start to end, one lane for each doctor, table or room, grey where it is taken.
 *  The block slides to where the booking would go, so a choice is seen, not only read. */
export function Strip({
  span,
  ticks,
  lanes,
  block,
  was,
  freed,
}: {
  span: Range
  ticks: { at: number; label: string }[]
  lanes: StripLane[]
  block: StripBlock | null
  /** Where the booking is today, while a new time is being picked. */
  was?: StripBlock | null
  /** A cancelled booking: its place is drawn as free again. */
  freed?: StripBlock | null
}) {
  const [from, to] = span
  const left = (value: number) => `${((Math.min(to, Math.max(from, value)) - from) / (to - from)) * 100}%`
  const width = (range: Range) => `${((Math.min(to, range[1]) - Math.max(from, range[0])) / (to - from)) * 100}%`
  const top = (lane: string) => Math.max(0, lanes.findIndex((item) => item.id === lane)) * 80
  const seen = (item: StripBlock | null | undefined): item is StripBlock => !!item && item.range[1] > from && item.range[0] < to
  const many = lanes.length > 1

  return (
    <div>
      <div className="overflow-x-auto">
        <div className="flex" style={{ minWidth: many ? 430 : 320 }}>
          {many && (
            <div className="w-24 shrink-0 pt-7 text-sm font-bold">
              {lanes.map((lane) => (
                <div key={lane.id} className={cx('mb-2 flex h-[72px] items-center pe-2 leading-tight transition-opacity', block && block.lane !== lane.id && 'opacity-50')}>
                  {lane.name}
                </div>
              ))}
            </div>
          )}
          <div className="flex-1 pt-7">
            <div className="relative" style={{ height: lanes.length * 80 - 8 }}>
              {lanes.map((lane, index) => (
                <div key={lane.id} className={cx('absolute inset-x-0 h-[72px] rounded-xl bg-surface-3 transition-opacity', block && block.lane !== lane.id && 'opacity-50')} style={{ top: index * 80 }} />
              ))}
              {ticks.map((tick) => (
                <div key={tick.at} className="absolute inset-y-0 border-s border-line-strong" style={{ insetInlineStart: left(tick.at) }}>
                  <span className="absolute inset-s-0 -top-6 font-mono text-xs whitespace-nowrap text-ink-3">{tick.label}</span>
                </div>
              ))}
              {lanes.flatMap((lane) =>
                lane.taken
                  .filter((range) => range[1] > from && range[0] < to)
                  .map((range) => <div key={`${lane.id} ${range[0]}`} className="absolute h-[38px] rounded-md bg-mood-calm" style={{ top: top(lane.id) + 26, insetInlineStart: left(range[0]), width: width(range) }} />),
              )}
              {seen(was) && <div className="absolute h-[38px] rounded-md border-2 border-dashed border-ink-3" style={{ top: top(was.lane) + 26, insetInlineStart: left(was.range[0]), width: width(was.range) }} />}
              {seen(freed) && (
                <>
                  <span className="absolute text-[13px] font-bold text-good" style={{ top: top(freed.lane) + 4, insetInlineStart: left(freed.range[0]) }}>
                    {freed.label}
                  </span>
                  <div className="absolute h-[38px] rounded-md border-2 border-dashed border-good" style={{ top: top(freed.lane) + 26, insetInlineStart: left(freed.range[0]), width: width(freed.range) }} />
                </>
              )}
              {seen(block) && (
                <div className="absolute inset-x-0 transition-[top] duration-[450ms] ease-out" style={{ top: top(block.lane) }}>
                  <span
                    className={cx(
                      'absolute top-1 text-[13px] font-bold whitespace-nowrap text-brand-ink transition-[inset-inline-start] duration-[450ms] ease-out',
                      // Near the end the name would run off the strip, so it hangs the other way.
                      (block.range[0] - from) / (to - from) > 0.7 && '-translate-x-2/3 rtl:translate-x-2/3',
                    )}
                    style={{ insetInlineStart: left(block.range[0]) }}
                  >
                    {block.label}
                  </span>
                  <div className="absolute top-[26px] h-[38px] min-w-1.5 rounded-md bg-brand transition-[inset-inline-start,width] duration-[450ms] ease-out" style={{ insetInlineStart: left(block.range[0]), width: width(block.range) }} />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <p className="mt-3 flex items-center gap-2 text-[13px] text-ink-3">
        <span aria-hidden className="size-3.5 rounded bg-mood-calm" />
        {t('bookings.alreadyTaken')}
      </p>
    </div>
  )
}
