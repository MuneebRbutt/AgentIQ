import { Play, Plus, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Button, Card, Field, IconButton, Notice, Segmented, Switch, cx } from '../../../components/ui'
import { t } from '../../../i18n'
import type { Config } from '../../../lib/catalog'
import { lengthWords } from '../../../lib/lengths'
import { MESSAGES, filled, isOn, wordsFor, type Message, type Word } from '../../../lib/messages'
import { useProfileDraft, type ProfileDraft } from '../../../lib/useProfileDraft'
import { useProfile } from '../profile-context'
import { TextField } from './fields'
import { PreviewTitle, SetupPage } from './SetupPage'

const REMINDERS = [1, 2, 3, 6, 12, 24, 48, 72, 168]
const DELAYS = [0, 15, 30, 60, 120, 240, 1440]
const MOST_REMINDERS = 3
const STEP_MS = 1900

const CHANNELS = [
  { value: 'sms', label: t('setup.messages.sms') },
  { value: 'email', label: t('setup.messages.email') },
] as const

const reminders = (config: Config) => config.follow_up?.reminder_hours_before ?? [24]

function whenWords(config: Config, message: Message): string {
  if (message === 'feedback') return t('setup.messages.kind.feedback.when', { time: lengthWords(config.follow_up?.feedback_delay_minutes ?? 60) })
  if (message !== 'reminder') return t(`setup.messages.kind.${message}.when`)
  const hours = reminders(config).map((hour) => lengthWords(hour * 60))
  if (hours.length === 0) return t('setup.messages.noReminder')
  return t('setup.messages.kind.reminder.when', { time: hours.length > 1 ? t('businesses.and', { first: hours.slice(0, -1).join(', '), last: hours[hours.length - 1] }) : hours[0] })
}

/** The messages customers get by themselves: which, when, how and in what words (FR-07). */
export function MessagesPage() {
  const form = useProfileDraft(useProfile())
  const { draft, set } = form
  const [chosen, setChosen] = useState<Message>('confirmation')
  // While playing: how many of the messages of one booking have gone out.
  const [step, setStep] = useState<number | null>(null)
  const story = (['confirmation', 'feedback', 'reminder'] as const).filter((message) => isOn(draft, message))
  const playing = step !== null && step < story.length
  const shown = playing ? story[step] : chosen

  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => setStep((current) => (current === null ? null : current + 1)), STEP_MS)
    return () => clearTimeout(timer)
  }, [playing, step])

  function choose(message: Message) {
    setStep(null)
    setChosen(message)
  }
  function toggle(message: Message, on: boolean) {
    choose(message)
    if (message === 'reminder') set(['follow_up', 'reminder_hours_before'], on ? [24] : [])
    else set(['follow_up', message], on)
  }

  return (
    <SetupPage page="messages" form={form} preview={<Phone config={draft} message={shown} playing={playing} share={step === null ? 0 : step / Math.max(1, story.length)} onPlay={story.length > 0 ? () => setStep(0) : undefined} />}>
      <Card flush>
        <ul>
          {MESSAGES.map((message) => {
            const on = isOn(draft, message)
            const position = (story as readonly Message[]).indexOf(message)
            const sent = step !== null && position >= 0 && position < step + (playing ? 1 : 0)
            const name = t(`setup.messages.kind.${message}.name`)
            return (
              <li key={message} className={cx('flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-5 py-2.5 transition-colors first:rounded-t-2xl last:rounded-b-2xl last:border-b-0', shown === message && 'bg-brand-soft')}>
                <button type="button" aria-pressed={shown === message} onClick={() => choose(message)} className="flex min-h-12 flex-[1_1_220px] items-center gap-3.5 text-start">
                  <span aria-hidden className={cx('size-4.5 shrink-0 rounded-full border-3 transition-colors duration-300', !on ? 'border-mood-calm' : sent ? 'border-mood-happy bg-mood-happy' : 'border-link')} />
                  <span className={cx('min-w-0 flex-1', !on && 'text-ink-3')}>
                    <strong>{name}</strong>
                    <span className="block text-[13.5px] text-ink-2">{whenWords(draft, message)}</span>
                  </span>
                  {(sent || !on) && <span className={cx('text-[13px] font-bold', sent ? 'text-good' : 'text-ink-3')}>{sent ? t('setup.messages.sent') : t('setup.messages.offState')}</span>}
                </button>
                {message === 'update' ? <span className="w-12" /> : <Switch on={on} onChange={(next) => toggle(message, next)} label={t('setup.messages.send', { name })} />}
              </li>
            )
          })}
        </ul>
      </Card>
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-3">
          <strong className="text-sm">{t('setup.messages.sendBy')}</strong>
          <Segmented label={t('setup.messages.sendBy')} value={draft.follow_up?.channel ?? 'sms'} options={[...CHANNELS]} onChange={(channel) => set(['follow_up', 'channel'], channel)} />
        </div>
        <p className="text-[13px] text-ink-3">{t('setup.messages.sendByHint')}</p>
      </div>
      <Editor key={chosen} form={form} message={chosen} />
    </SetupPage>
  )
}

function Editor({ form, message }: { form: ProfileDraft; message: Message }) {
  const { draft, set } = form
  const field = `${message}_message` as const
  const text = draft.follow_up?.[field] ?? ''
  const area = useRef<HTMLInputElement & HTMLTextAreaElement>(null)

  // Puts the detail where the cursor is, and the cursor after it.
  function insert(word: Word) {
    const token = `{${word}}`
    const from = area.current?.selectionStart ?? text.length
    const to = area.current?.selectionEnd ?? from
    set(['follow_up', field], text.slice(0, from) + token + text.slice(to))
    requestAnimationFrame(() => {
      area.current?.focus()
      area.current?.setSelectionRange(from + token.length, from + token.length)
    })
  }

  return (
    <Card title={t(`setup.messages.kind.${message}.name`)}>
      <div className="space-y-4">
        {message === 'reminder' && <Reminders form={form} />}
        {message === 'feedback' && isOn(draft, 'feedback') && (
          <Field label={t('setup.messages.delay')}>
            {(props) => (
              <select {...props} value={draft.follow_up?.feedback_delay_minutes ?? 60} onChange={(event) => set(['follow_up', 'feedback_delay_minutes'], Number(event.target.value))}>
                {withValue(DELAYS, draft.follow_up?.feedback_delay_minutes ?? 60).map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {lengthWords(minutes)}
                  </option>
                ))}
              </select>
            )}
          </Field>
        )}
        <TextField path={['follow_up', field]} label={t('setup.messages.message')} rows={4} maxLength={4000} inputRef={area} />
        <div>
          <p className="mb-2 text-[13.5px] text-ink-2">{t('setup.messages.fill')}</p>
          <div className="flex flex-wrap gap-2">
            {wordsFor(message).map((word) => (
              <button
                key={word}
                type="button"
                // Keeps the cursor in the message.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => insert(word)}
                className="min-h-11 rounded-full border border-dashed border-ink-3 bg-surface px-3.5 text-[13.5px] font-semibold hover:border-link hover:text-link"
              >
                {t(`setup.messages.words.${word}`)}
              </button>
            ))}
          </div>
        </div>
        {text.includes('{business_phone}') && !draft.contact?.phone && <Notice tone="warn">{t('setup.messages.noPhone')}</Notice>}
      </div>
    </Card>
  )
}

const withValue = (values: number[], value: number) => [...new Set([...values, value])].sort((a, b) => a - b)

function Reminders({ form }: { form: ProfileDraft }) {
  const hours = reminders(form.draft)
  const update = (next: number[]) => form.set(['follow_up', 'reminder_hours_before'], next)
  const free = REMINDERS.find((hour) => !hours.includes(hour) && hour < Math.min(...hours)) ?? REMINDERS.find((hour) => !hours.includes(hour))
  if (hours.length === 0) return <p className="text-ink-2">{t('setup.messages.off')}</p>
  return (
    <div role="group" aria-label={t('setup.messages.times')} className="space-y-3">
      {hours.map((hour, index) => (
        <div key={index} className="flex items-end gap-2">
          <Field label={t('setup.messages.timeBefore', { number: index + 1 })} className="max-w-64 flex-1">
            {(props) => (
              <select {...props} value={hour} onChange={(event) => update(hours.map((item, position) => (position === index ? Number(event.target.value) : item)))}>
                {withValue(REMINDERS, hour).map((option) => (
                  <option key={option} value={option}>
                    {t('setup.rules.before', { time: lengthWords(option * 60) })}
                  </option>
                ))}
              </select>
            )}
          </Field>
          {hours.length > 1 && (
            <IconButton variant="ghost" label={t('setup.messages.removeTime', { number: index + 1 })} onClick={() => update(hours.filter((_, position) => position !== index))}>
              <Trash2 aria-hidden className="size-4" />
            </IconButton>
          )}
        </div>
      ))}
      {form.errorsAt(['follow_up', 'reminder_hours_before']).map((message) => (
        <p key={message} className="text-[13px] font-semibold text-bad">
          {message}
        </p>
      ))}
      {hours.length < MOST_REMINDERS && free && (
        <Button variant="secondary" size="sm" icon={<Plus aria-hidden className="size-4" />} onClick={() => update([...hours, free].sort((a, b) => b - a))}>
          {t('setup.messages.addTime')}
        </Button>
      )}
    </div>
  )
}

/** The message on a customer's phone, and one booking from the first message to the last. */
function Phone({ config, message, playing, share, onPlay }: { config: Config; message: Message; playing: boolean; share: number; onPlay?: () => void }) {
  const on = isOn(config, message)
  const text = config.follow_up?.[`${message}_message`] ?? ''
  return (
    <>
      <PreviewTitle title={t('setup.messages.gets')}>{t('setup.messages.getsDetail')}</PreviewTitle>
      <Button variant="secondary" disabled={!onPlay || playing} icon={<Play aria-hidden className="size-3 fill-current" />} onClick={onPlay}>
        {playing ? t('setup.messages.playing') : t('setup.messages.play')}
      </Button>
      <div aria-hidden className="h-2 overflow-hidden rounded-full bg-line">
        <span className="block h-full rounded-full bg-mood-happy transition-[width] duration-500" style={{ width: `${share * 100}%` }} />
      </div>
      <div className="mx-auto w-full max-w-[290px] rounded-[36px] border-[9px] border-[#0b1020] bg-surface px-3.5 py-5 dark:border-line-strong">
        <p className="text-center text-[13px] font-bold break-words">{config.name}</p>
        <p className="mb-4 text-center text-[12.5px] text-ink-3">
          {(config.follow_up?.channel ?? 'sms') === 'email' ? t('setup.messages.email') : t('setup.messages.sms')} · {t(`setup.messages.kind.${message}.name`)}
        </p>
        <div aria-live="polite" className="min-h-56">
          <p key={`${message}-${playing}`} className={cx('animate-pop-in rounded-[18px] px-3.5 py-3 text-sm break-words', on ? 'bg-brand text-on-brand' : 'bg-surface-3 text-ink-2')}>{on ? filled(config, text) : t('setup.messages.off')}</p>
        </div>
      </div>
    </>
  )
}
