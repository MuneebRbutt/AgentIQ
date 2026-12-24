import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { Button, Card, IconButton, Segmented, Switch, cx } from '../../../components/ui'
import { t } from '../../../i18n'
import { byNight, type Config } from '../../../lib/catalog'
import { clock, weekdayName, WEEKDAYS } from '../../../lib/days'
import { lengthWords, roughly } from '../../../lib/lengths'
import { newId } from '../../../lib/new-items'
import { useProfileDraft, type ProfileDraft } from '../../../lib/useProfileDraft'
import { useProfile } from '../profile-context'
import { NumberField, StopSlider, TextField, TimeField } from './fields'
import { PreviewTitle, SetupPage, Talk } from './SetupPage'

const HOUR = 60
const DAY = 24 * HOUR
const NOTICE = [0, 30, HOUR, 2 * HOUR, 4 * HOUR, 12 * HOUR, DAY, 2 * DAY, 7 * DAY]
const ADVANCE = [1, 2, 3, 7, 14, 21, 30, 60, 90, 180, 365, 730]
const CANCEL = [0, 1, 2, 4, 6, 12, 24, 48, 72, 168]

const MODES = [
  { value: 'time_slot', label: t('setup.rules.slot') },
  { value: 'overnight', label: t('setup.rules.stay') },
] as const

/** How bookings work and what has to be asked. The assistant cannot go around these: they
 *  are checked in code, not by the model (FR-04, FR-08-04). */
export function RulesPage() {
  const form = useProfileDraft(useProfile())
  const { draft, set } = form
  const rules = draft.booking_rules
  const nights = byNight(draft)
  const cancel = rules.cancellation_notice_hours ?? 24

  // The two kinds of booking have settings of their own; the other kind's must go.
  function switchTo(mode: 'time_slot' | 'overnight') {
    const { slot_minutes, default_duration_minutes, check_in_time, check_out_time, max_nights, ...shared } = rules
    set(
      ['booking_rules'],
      mode === 'overnight'
        ? { ...shared, mode, check_in_time: check_in_time ?? '14:00', check_out_time: check_out_time ?? '12:00', max_nights: max_nights ?? 30 }
        : { ...shared, mode, slot_minutes: slot_minutes ?? 15, default_duration_minutes: default_duration_minutes ?? 30 },
    )
  }

  // An ordinary booking to show the last moment on: Thursday at 10:00, or the check-in.
  const starts = 3 * DAY + (nights ? toClock(rules.check_in_time) : 10 * HOUR)
  const moment = (minutes: number) => {
    const at = ((minutes % (7 * DAY)) + 7 * DAY) % (7 * DAY)
    return `${weekdayName(WEEKDAYS[Math.floor(at / DAY)])}, ${clock(at % DAY)}`
  }

  return (
    <SetupPage page="rules" form={form} preview={<TryTime config={draft} />}>
      <Card title={t('setup.rules.kind')}>
        <div className="space-y-4">
          <Segmented label={t('setup.rules.kind')} value={rules.mode} options={[...MODES]} onChange={switchTo} />
          <div className="grid gap-4 sm:grid-cols-2">
            {nights ? (
              <>
                <TimeField path={['booking_rules', 'check_in_time']} label={t('setup.rules.checkIn')} />
                <TimeField path={['booking_rules', 'check_out_time']} label={t('setup.rules.checkOut')} />
                <NumberField path={['booking_rules', 'max_nights']} label={t('setup.rules.longest')} min={1} max={365} optional className="sm:col-span-2" />
              </>
            ) : (
              <>
                <NumberField path={['booking_rules', 'slot_minutes']} label={t('setup.rules.every')} min={5} max={240} step={5} />
                <NumberField path={['booking_rules', 'default_duration_minutes']} label={t('setup.rules.usual')} hint={t('setup.rules.usualHint')} min={5} max={1440} step={5} optional />
              </>
            )}
            <NumberField path={['booking_rules', 'min_party_size']} label={t('setup.rules.smallest')} min={1} max={1000} />
            <NumberField path={['booking_rules', 'max_party_size']} label={t('setup.rules.largest')} min={1} max={1000} />
          </div>
        </div>
      </Card>
      <Card title={t('setup.rules.limits')} description={t('setup.rules.staff')}>
        <div className="space-y-2">
          <StopSlider
            label={t('setup.rules.notice')}
            stops={NOTICE}
            value={rules.min_notice_minutes ?? 0}
            words={(minutes) => (minutes === 0 ? t('setup.rules.noNotice') : t('setup.rules.ahead', { time: lengthWords(minutes) }))}
            onChange={(minutes) => set(['booking_rules', 'min_notice_minutes'], minutes)}
          />
          <StopSlider
            label={t('setup.rules.advance')}
            stops={ADVANCE}
            value={rules.max_advance_days ?? 90}
            words={(days) => t('setup.rules.ahead', { time: roughly(days * DAY) })}
            onChange={(days) => set(['booking_rules', 'max_advance_days'], days)}
          />
          <StopSlider
            label={t('setup.rules.change')}
            stops={CANCEL}
            value={cancel}
            words={(hours) => (hours === 0 ? t('setup.rules.anyTime') : t('setup.rules.before', { time: lengthWords(hours * HOUR) }))}
            onChange={(hours) => set(['booking_rules', 'cancellation_notice_hours'], hours)}
          />
          <p aria-live="polite" className="rounded-[14px] bg-surface-2 px-4 py-3 text-sm">
            {cancel === 0 ? t('setup.rules.changeAny', { start: moment(starts) }) : t('setup.rules.changeLine', { start: moment(starts), end: moment(starts - cancel * HOUR) })}
          </p>
        </div>
      </Card>
      <Details form={form} />
    </SetupPage>
  )
}

function toClock(time: string | null | undefined): number {
  const [hours, minutes] = (time ?? '14:00').split(':')
  return Number(hours) * HOUR + Number(minutes)
}

function Details({ form }: { form: ProfileDraft }) {
  const { draft, set } = form
  const { required_details: asked = [], custom_fields: fields = [] } = draft.booking_rules
  const toggle = (detail: 'phone' | 'email', on: boolean) => set(['booking_rules', 'required_details'], (['name', 'phone', 'email'] as const).filter((item) => item === 'name' || (item === detail ? on : asked.includes(item))))
  return (
    <Card title={t('setup.rules.details')}>
      <ul className="divide-y divide-line">
        <li className="flex min-h-13 items-center justify-between gap-3">
          <span className="font-semibold">{t('setup.rules.askName')}</span>
          <span className="text-sm text-ink-3">{t('setup.rules.always')}</span>
        </li>
        {(['phone', 'email'] as const).map((detail) => {
          const label = detail === 'phone' ? t('setup.rules.askPhone') : t('setup.rules.askEmail')
          return (
            <li key={detail} className="flex min-h-13 items-center justify-between gap-3">
              <span className="font-semibold">{label}</span>
              <Switch on={asked.includes(detail)} onChange={(on) => toggle(detail, on)} label={label} />
            </li>
          )
        })}
        {fields.map((field, index) => (
          <li key={field.key} className="flex flex-wrap items-end gap-x-4 gap-y-2 py-3">
            <TextField path={['booking_rules', 'custom_fields', index, 'label']} label={t('setup.rules.question')} hint={field.label ? undefined : t('setup.rules.questionHint')} maxLength={200} className="flex-[1_1_220px]" />
            <span className="flex items-center gap-2">
              <Switch
                on={field.required !== false}
                onChange={(on) => set(['booking_rules', 'custom_fields', index, 'required'], on)}
                label={`${t('setup.rules.required')}: ${field.label}`}
                words={[t('setup.rules.required'), t('setup.rules.notRequired')]}
              />
              <IconButton variant="ghost" label={t('common.removeItem', { name: field.label || t('setup.rules.question') })} onClick={() => set(['booking_rules', 'custom_fields'], fields.filter((item) => item !== field))}>
                <Trash2 aria-hidden className="size-4" />
              </IconButton>
            </span>
          </li>
        ))}
      </ul>
      <Button variant="secondary" className="mt-3" icon={<Plus aria-hidden className="size-4" />} onClick={() => set(['booking_rules', 'custom_fields'], [...fields, { key: newId(), label: '', required: true }])}>
        {t('setup.rules.addQuestion')}
      </Button>
    </Card>
  )
}

const SLIDER = 100

/** Any moment from now to past the limit, against the limits on the page. Near times get
 *  as much room as far ones, or "2 hours" would be a dot beside "a year". */
function TryTime({ config }: { config: Config }) {
  const rules = config.booking_rules
  const notice = rules.min_notice_minutes ?? 0
  const latest = (rules.max_advance_days ?? 90) * DAY
  const furthest = latest * 2
  const [at, setAt] = useState(45)
  const share = (minutes: number) => (Math.log1p(minutes) / Math.log1p(furthest)) * 100
  const minutes = Math.expm1((at / SLIDER) * Math.log1p(furthest))
  const state = minutes < notice ? 'soon' : minutes > latest ? 'far' : 'ok'
  const when = minutes < 1 ? t('setup.rules.now') : t('setup.rules.fromNow', { time: roughly(minutes) })
  const { required_details: asked = [], custom_fields: fields = [] } = rules
  const questions = [...(['name', 'phone', 'email'] as const).filter((item) => item === 'name' || asked.includes(item)).map((item) => t(`setup.rules.asks.${item}`)), ...fields.map((field) => field.label).filter(Boolean)]

  return (
    <>
      <PreviewTitle title={t('setup.rules.can')}>{t('setup.rules.canDetail')}</PreviewTitle>
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <strong className="text-[17px]">{when}</strong>
        <span className={cx('rounded-full px-3.5 py-1 font-bold transition-colors', state === 'ok' ? 'bg-good-soft text-good' : 'bg-bad-soft text-bad')}>
          {state === 'ok' ? t('setup.rules.ok') : state === 'soon' ? t('setup.rules.tooSoon') : t('setup.rules.tooFar')}
        </span>
      </div>
      <div>
        <div aria-hidden className="relative h-6 overflow-hidden rounded-full bg-bad-line">
          <span className="absolute inset-y-0 bg-mood-happy transition-[inset-inline-start,width] duration-300" style={{ insetInlineStart: `${share(notice)}%`, width: `${share(latest) - share(notice)}%` }} />
        </div>
        <input type="range" aria-label={t('setup.rules.tryTime')} aria-valuetext={when} min={0} max={SLIDER} value={at} onChange={(event) => setAt(Number(event.target.value))} className="block h-11 w-full cursor-pointer accent-link" />
        <div aria-hidden className="-mt-1.5 flex justify-between text-[13px] text-ink-3">
          <span>{t('setup.rules.now')}</span>
          <span>{t('setup.rules.green')}</span>
        </div>
      </div>
      <Talk
        ask={t('setup.rules.ask')}
        reply={state === 'soon' ? t('setup.rules.replySoon', { time: lengthWords(notice) }) : state === 'far' ? t('setup.rules.replyFar', { time: roughly(latest) }) : t('setup.rules.replyOk')}
      />
      <h3>{t('setup.rules.order')}</h3>
      <ol className="space-y-2">
        {questions.map((question, index) => (
          <li key={`${index}-${question}`} className="flex items-center gap-2.5 text-sm">
            <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-night font-display font-bold text-white">
              {index + 1}
            </span>
            {question}
          </li>
        ))}
      </ol>
    </>
  )
}
