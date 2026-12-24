import { useState } from 'react'

import { Button, Card, Switch, cx } from '../../../components/ui'
import { t } from '../../../i18n'
import type { Range } from '../../../lib/calendar'
import { DAY } from '../../../lib/calendar'
import { clock, WEEKDAYS, weekdayName, type Weekday } from '../../../lib/days'
import { openAt, rangesOf, scaleOf, type OpenState } from '../../../lib/hours'
import { useProfileDraft } from '../../../lib/useProfileDraft'
import { useProfile } from '../profile-context'
import { Slider, TimeField } from './fields'
import { PreviewTitle, SetupPage, Talk } from './SetupPage'

const USUAL = [{ opens: '09:00', closes: '17:00' }]
const STEP = 15

/** When the business is open, drawn as a week, with a caller to test it (FR-08-04). */
export function HoursPage() {
  const form = useProfileDraft(useProfile())
  const { draft, set } = form
  const hours = draft.opening_hours
  const [day, setDay] = useState<Weekday>(WEEKDAYS[0])
  const [call, setCall] = useState(14 * 60 + 30)
  const scale = scaleOf(hours)
  const at = Math.min(scale[1], Math.max(scale[0], call))
  const state = openAt(hours, day, at)
  // Half past midnight on Friday's page is already Saturday.
  const callDay = weekdayName(WEEKDAYS[(WEEKDAYS.indexOf(day) + Math.floor(at / DAY)) % 7])
  const openings = hours[day] ?? []

  const place = (minutes: number) => `${((minutes - scale[0]) / (scale[1] - scale[0])) * 100}%`

  function toggle(weekday: Weekday, open: boolean) {
    setDay(weekday)
    set(['opening_hours', weekday], open ? USUAL : [])
  }

  return (
    <SetupPage
      page="hours"
      form={form}
      preview={
        <>
          <PreviewTitle title={t('setup.hours.callsOn')}>{t('setup.hours.callsDetail')}</PreviewTitle>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-display text-[28px] leading-tight font-bold">
              {callDay} {clock(at)}
            </p>
            <span className={cx('rounded-full px-3.5 py-1 font-bold transition-colors', state.open ? 'bg-good-soft text-good' : 'bg-bad-soft text-bad')}>{state.open ? t('setup.hours.open') : t('setup.hours.closed')}</span>
          </div>
          <Slider label={t('setup.hours.callTime')} shown={clock(at)} value={at} min={scale[0]} max={scale[1]} step={STEP} ends={[clock(scale[0]), clock(scale[1])]} onChange={setCall} />
          <Talk ask={t('setup.hours.ask')} reply={answer(state)} />
        </>
      }
    >
      <Card flush>
        <ul>
          {WEEKDAYS.map((weekday) => {
            const ranges = rangesOf(hours, weekday)
            const open = (hours[weekday] ?? []).length > 0
            return (
              <li key={weekday} className={cx('flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line px-5 py-2 transition-colors first:rounded-t-2xl', weekday === day && 'bg-brand-soft')}>
                <span className="flex w-40 items-center gap-3">
                  <Switch on={open} onChange={(next) => toggle(weekday, next)} label={t('setup.hours.openOn', { day: weekdayName(weekday) })} />
                  <strong aria-hidden className="text-sm">
                    {weekdayName(weekday)}
                  </strong>
                </span>
                <button type="button" aria-pressed={weekday === day} aria-label={`${t('setup.hours.edit', { day: weekdayName(weekday) })}: ${said(ranges)}`} onClick={() => setDay(weekday)} className="min-w-0 flex-[1_1_220px] py-1 text-start">
                  <span className="font-mono text-[12.5px] text-ink-2">{said(ranges)}</span>
                  <span aria-hidden className="relative mt-1 block h-4 rounded-full bg-line">
                    {ranges.map(([from, to], index) => (
                      <span key={index} className="absolute inset-y-0 rounded-full bg-mood-happy transition-[inset-inline-start,width] duration-300" style={{ insetInlineStart: place(from), width: `${((to - from) / (scale[1] - scale[0])) * 100}%` }} />
                    ))}
                    {weekday === day && <span className="absolute -inset-y-1.5 w-[3px] rounded-full bg-ink" style={{ insetInlineStart: place(at) }} />}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        <div aria-hidden className="flex justify-between px-5 pt-2 pb-3 font-mono text-xs text-ink-3 sm:ps-[196px]">
          <span>{clock(scale[0])}</span>
          <span>{clock(scale[1])}</span>
        </div>
      </Card>
      <Card title={weekdayName(day)}>
        {openings.length === 0 && <p className="text-ink-2">{t('setup.hours.closedAll')}</p>}
        <div className="space-y-4">
          {openings.map((_, index) => (
            <div key={`${day}-${index}`}>
              <div className="flex flex-wrap items-start gap-4">
                <TimeField path={['opening_hours', day, index, 'opens']} label={index ? t('setup.hours.opensAgain') : t('setup.hours.opens')} className="flex-[1_1_130px]" />
                <TimeField path={['opening_hours', day, index, 'closes']} label={index ? t('setup.hours.closesAgain') : t('setup.hours.closes')} className="flex-[1_1_130px]" />
              </div>
              {form.errorsAt(['opening_hours', day, index]).map((message) => (
                <p key={message} className="mt-1.5 text-[13px] font-semibold text-bad">
                  {message}
                </p>
              ))}
            </div>
          ))}
          {openings.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {openings.length === 1 ? (
                <Button variant="secondary" onClick={() => set(['opening_hours', day], [...openings, afterwards(rangesOf(hours, day)[0])])}>
                  {t('setup.hours.second')}
                </Button>
              ) : (
                <Button variant="secondary" onClick={() => set(['opening_hours', day], openings.slice(0, -1))}>
                  {t('setup.hours.removeSecond')}
                </Button>
              )}
              <Button variant="secondary" onClick={() => set(['opening_hours'], Object.fromEntries(WEEKDAYS.map((weekday) => [weekday, hours[weekday]?.length ? openings : []])))}>
                {t('setup.hours.copyAll')}
              </Button>
            </div>
          )}
        </div>
      </Card>
    </SetupPage>
  )
}

function said(ranges: Range[]): string {
  return ranges.length ? ranges.map(([from, to]) => `${clock(from)} – ${clock(to)}`).join(',  ') : t('setup.hours.closed')
}

/** A second opening that starts after the first one, as far as the day allows. */
function afterwards(first: Range | undefined) {
  const from = Math.min((first?.[1] ?? 13 * 60) + 60, 22 * 60)
  return { opens: clock(from), closes: clock(Math.min(from + 240, 23 * 60 + 45)) }
}

function answer(state: OpenState): string {
  if (state.open) return state.always ? t('setup.hours.always') : t('setup.hours.until', { time: clock(state.until) })
  if (!state.next) return t('setup.hours.never')
  const time = clock(state.next.at)
  return state.next.sameDay ? t('setup.hours.laterToday', { time }) : t('setup.hours.laterDay', { day: weekdayName(state.next.day), time })
}
