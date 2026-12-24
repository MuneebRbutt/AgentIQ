import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { api, unwrap } from '../../api/client'
import type { Escalation } from '../../api/profiles'
import { t } from '../../i18n'
import { reasonLine } from '../../lib/escalations'
import { formatClock } from '../../lib/format'
import { moodOf, moodWord } from '../../lib/mood'
import { at } from '../../lib/nav'
import { errorText } from '../../lib/status'
import { Button, Card, CardLink, Face, Field, Notice, Steps, cx } from '../ui'

const STEPS = ['open', 'acknowledged', 'resolved'] as const
const NAMES = { open: 'conversations.stepWaiting', acknowledged: 'conversations.stepCalling', resolved: 'conversations.stepDone' } as const
const HEADLINE = { open: 'conversations.needs', acknowledged: 'conversations.needsBeing', resolved: 'conversations.needsDone' } as const

/** A customer who needs a person, from "waiting" to "done", with everything needed to call
 *  them back: the number, why AgentIQ stopped and a note for the team (FR-06-04). */
export function HandOff({ escalation, name, email, timeZone }: { escalation: Escalation; name: string; email: string | null; timeZone: string }) {
  const { profile_id: profileId, status } = escalation
  const queryClient = useQueryClient()
  const [note, setNote] = useState(escalation.note ?? '')
  const update = useMutation({
    mutationFn: (body: { status: Escalation['status']; note?: string }) =>
      unwrap(
        api.PATCH('/api/v1/profiles/{profile_id}/escalations/{escalation_id}', {
          params: { path: { profile_id: profileId, escalation_id: escalation.id } },
          body,
        }),
      ),
    onSuccess: () => Promise.all(['escalations', 'session', 'sessions', 'analytics'].map((key) => queryClient.invalidateQueries({ queryKey: [key, profileId] }))),
  })
  const at_ = STEPS.indexOf(status)
  const phone = escalation.customer_phone
  const mood = moodOf(escalation.sentiment_label)

  return (
    <Card flush className="border-warn-line!">
      <div className="grid lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-[22px] p-6">
          <h2 className="text-[26px] leading-tight">{t(HEADLINE[status], { name })}</h2>
          <Steps steps={STEPS.map((step, index) => ({ label: t(NAMES[step]), tone: index > at_ ? 'todo' : step === 'resolved' ? 'good' : 'done' }))} current={at_} />
          {update.isError && <Notice>{errorText(update.error)}</Notice>}
          {status === 'open' && (
            <div className="flex flex-wrap items-center gap-2.5">
              {phone && (
                <a href={`tel:${phone.replaceAll(' ', '')}`} className="inline-flex h-11 items-center rounded-full bg-brand px-6 font-bold text-on-brand hover:bg-brand-hover">
                  {t('conversations.call', { phone })}
                </a>
              )}
              {!phone && email && (
                <a href={`mailto:${email}`} className="inline-flex h-11 items-center rounded-full bg-brand px-6 font-bold text-on-brand hover:bg-brand-hover">
                  {t('conversations.write', { email })}
                </a>
              )}
              {!phone && !email && <p className="basis-full text-ink-2">{t('conversations.noContact')}</p>}
              <Button variant="secondary" loading={update.isPending} onClick={() => update.mutate({ status: 'acknowledged' })}>
                {phone ? t('conversations.iCall') : t('conversations.iTake')}
              </Button>
            </div>
          )}
          {status === 'acknowledged' && (
            <div className="space-y-3.5">
              <Field label={t('conversations.whatDone')} hint={t('conversations.whatDoneHint')}>
                {(props) => <textarea {...props} rows={3} maxLength={2000} value={note} onChange={(event) => setNote(event.target.value)} />}
              </Field>
              <Button loading={update.isPending} onClick={() => update.mutate({ status: 'resolved', note: note.trim() })}>
                {t('conversations.markDone')}
              </Button>
            </div>
          )}
          {status === 'resolved' && (
            <div className="space-y-3">
              <div className="rounded-[14px] bg-good-soft px-4 py-3.5">
                <strong>{t('conversations.note')}</strong>
                <p className="whitespace-pre-line">{escalation.note || t('conversations.noNote')}</p>
              </div>
              <Button variant="secondary" loading={update.isPending} onClick={() => update.mutate({ status: 'open' })}>
                {t('conversations.openAgain')}
              </Button>
            </div>
          )}
          <div className="border-t border-line pt-4">
            <p className="mb-1 text-[13px] text-ink-3">{t('conversations.saidLast')}</p>
            <p className="font-quote text-[24px] leading-tight italic">“{escalation.customer_message}”</p>
          </div>
        </div>
        <div className="space-y-4 bg-bad-soft p-6 max-lg:rounded-b-2xl lg:rounded-e-2xl">
          <h3 className="text-lg">{t('conversations.why')}</h3>
          {escalation.sentiment_label && (
            <div className="flex items-center gap-4">
              <Face mood={mood} className="size-16" />
              <div>
                <p className={cx('font-display text-[26px] leading-tight font-bold', mood === 'upset' && 'text-bad')}>{moodWord(mood)}</p>
                <p className="text-ink-2">{t('conversations.sure', { percent: Math.round((escalation.sentiment_confidence ?? 0) * 100) })}</p>
              </div>
            </div>
          )}
          <p className="text-ink-2">{t('conversations.whyDetail', { reason: reasonLine(escalation.reasons) })}</p>
          <p className="border-t border-bad-line pt-3 text-sm text-ink-2">
            {t(`conversations.told.${escalation.notification}`, { time: escalation.notified_at ? formatClock(escalation.notified_at, timeZone) : '' })}{' '}
            {escalation.notification !== 'sent' && <CardLink to={at(profileId, 'setup', 'alerts')}>{t('conversations.setAlerts')}</CardLink>}
          </p>
        </div>
      </div>
    </Card>
  )
}
