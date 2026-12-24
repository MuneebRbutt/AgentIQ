import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Send } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'

import { api, unwrap } from '../../api/client'
import { useFollowUpsQuery, type FollowUp } from '../../api/operations'
import { Button, ButtonLink, Card, CardLink, EmptyState, ErrorState, Loading, Notice, PageHeader, Pagination, Segmented, StatusPill, Steps, cx, useToast } from '../../components/ui'
import { t } from '../../i18n'
import { formatBookingTime } from '../../lib/format'
import { at } from '../../lib/nav'
import { errorText } from '../../lib/status'
import { useNow } from '../../lib/useNow'
import { useWide } from '../../lib/useWide'
import { useProfile } from './profile-context'

const PAGE = 25
type Show = 'all' | 'pending' | 'sent' | 'failed'
const FILTERS: { value: Show; label: string }[] = [
  { value: 'all', label: t('common.all') },
  { value: 'pending', label: t('followUps.scheduled') },
  { value: 'sent', label: t('followUps.sent') },
  { value: 'failed', label: t('followUps.failed') },
]

/** Every message AgentIQ sends by itself, what became of it, and stopping one that has not
 *  gone out yet (FR-07, FR-08-03). */
export function FollowUpsPage() {
  const { id, config } = useProfile()
  const [params, setParams] = useSearchParams()
  const [page, setPage] = useState(0)
  const [chosen, setChosen] = useState<string | null>(null)
  const wide = useWide()
  const show = FILTERS.find((filter) => filter.value === params.get('show'))?.value ?? 'all'
  const messages = useFollowUpsQuery(id, { status: show === 'all' ? undefined : show, limit: PAGE + 1, offset: page * PAGE })
  const rows = messages.data?.slice(0, PAGE) ?? []
  // Beside the list one message is always open; under a row only when it was pressed.
  const openId = rows.find((item) => item.id === chosen)?.id ?? (wide ? rows[0]?.id : undefined)

  function choose(next: Show) {
    setPage(0)
    setParams(next === 'all' ? {} : { show: next }, { replace: true })
  }

  return (
    <>
      <PageHeader title={t('followUps.title')} description={t('followUps.detail')} actions={<Segmented label={t('followUps.show')} value={show} options={FILTERS} onChange={choose} />} />
      {messages.isPending && <Loading rows={6} />}
      {messages.isError && <ErrorState error={messages.error} onRetry={() => void messages.refetch()} />}
      {messages.data && rows.length === 0 && (
        <Card flush>
          {show === 'all' ? (
            <EmptyState
              icon={<Send aria-hidden />}
              title={t('followUps.none')}
              action={
                <ButtonLink variant="secondary" to={at(id, 'setup', 'messages')}>
                  {t('followUps.change')}
                </ButtonLink>
              }
            >
              {t('followUps.noneDetail')}
            </EmptyState>
          ) : (
            <EmptyState icon={<Send aria-hidden />} title={t('followUps.noneHere')}>
              {t('followUps.noneHereDetail')}
            </EmptyState>
          )}
        </Card>
      )}
      {rows.length > 0 && (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0">
            <ul aria-label={t('followUps.list')} className="overflow-hidden rounded-2xl border border-line bg-surface">
              {rows.map((item) => {
                const open = item.id === openId
                return (
                  <li key={item.id} className="border-b border-line last:border-b-0">
                    <button
                      type="button"
                      aria-expanded={wide ? undefined : open}
                      aria-pressed={wide ? open : undefined}
                      onClick={() => setChosen(open && !wide ? null : item.id)}
                      className={cx('flex min-h-[68px] w-full flex-wrap items-center gap-x-4 gap-y-1.5 px-5 py-3 text-start -outline-offset-3', open ? 'bg-brand-soft' : 'hover:bg-surface-2')}
                    >
                      <span className="min-w-0 flex-[1_1_200px]">
                        <strong className="block">{t(`followUps.kind.${item.kind}`)}</strong>
                        <span className="block text-[13.5px] text-ink-2">{t('followUps.to', { who: whoOf(item), when: formatBookingTime(item.sent_at ?? item.due_at, config.timezone) })}</span>
                      </span>
                      <StatusPill status={item.status} />
                    </button>
                    {!wide && open && (
                      <div className="border-t border-line bg-surface-2 p-5">
                        <Message key={item.id} item={item} />
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
            <Pagination page={page} hasNext={(messages.data?.length ?? 0) > PAGE} onPage={setPage} />
          </div>
          {wide && openId && (
            <section aria-label={t('followUps.chosen')} className="sticky top-6 rounded-3xl border border-line bg-surface-2 p-6">
              <Message key={openId} item={rows.find((item) => item.id === openId)!} />
            </section>
          )}
        </div>
      )}
    </>
  )
}

function whoOf(item: FollowUp): string {
  if (item.kind === 'escalation') return t('followUps.toTeam')
  return item.customer_name ?? (item.recipient || t('followUps.customer'))
}

type StepTone = 'done' | 'good' | 'bad' | 'todo'

// What each status means on the way from written to delivered.
const PATH: Record<FollowUp['status'], { middle: string; end: string; tones: [StepTone, StepTone, StepTone]; at: number }> = {
  pending: { middle: t('followUps.waits'), end: t('followUps.notYet'), tones: ['done', 'todo', 'todo'], at: 1 },
  sent: { middle: t('followUps.onItsWay'), end: t('followUps.accepted'), tones: ['good', 'good', 'good'], at: 2 },
  failed: { middle: t('followUps.tried'), end: t('followUps.notDelivered'), tones: ['done', 'bad', 'todo'], at: 2 },
  logged: { middle: t('followUps.recorded'), end: t('followUps.notYet'), tones: ['done', 'todo', 'todo'], at: 1 },
  cancelled: { middle: t('followUps.stopped'), end: t('followUps.willNot'), tones: ['done', 'todo', 'todo'], at: 1 },
}

function Message({ item }: { item: FollowUp }) {
  const { id, config } = useProfile()
  const queryClient = useQueryClient()
  const toast = useToast()
  const now = useNow(60_000)
  const [asking, setAsking] = useState(false)
  const cancel = useMutation({
    mutationFn: () => unwrap(api.POST('/api/v1/profiles/{profile_id}/follow-ups/{follow_up_id}/cancel', { params: { path: { profile_id: id, follow_up_id: item.id } } })),
    onSuccess: () => toast.success(t('followUps.cancelledToast')),
    // It may have been sent a moment ago, so the list is asked for again either way.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['follow-ups', id] }),
  })
  const when = (value: string) => formatBookingTime(value, config.timezone)
  const path = PATH[item.status]
  const help = {
    pending: new Date(item.due_at).getTime() <= now ? t('followUps.helpNow') : t('followUps.helpWaits', { when: when(item.due_at) }),
    sent: t('followUps.helpSent'),
    failed: t('followUps.helpFailed', { recipient: item.recipient }),
    logged: t('followUps.helpLogged'),
    cancelled: t('followUps.helpCancelled'),
  }[item.status]

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[22px]">{t(`followUps.kind.${item.kind}`)}</h2>
        <p className="text-ink-2">{t('followUps.to', { who: whoOf(item), when: when(item.sent_at ?? item.due_at) })}</p>
      </div>
      <Steps current={path.at} steps={[t('followUps.written'), path.middle, path.end].map((label, index) => ({ label, tone: path.tones[index] }))} />
      <div className={cx('rounded-[18px] px-[18px] py-3.5 break-words whitespace-pre-line text-white', item.status === 'cancelled' ? 'bg-lane-5' : 'bg-brand')}>
        {item.channel === 'email' && item.subject && <strong className="mb-1 block">{item.subject}</strong>}
        {item.body}
      </div>
      <p className="font-bold">{help}</p>
      {cancel.isError && <Notice>{errorText(cancel.error)}</Notice>}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        {item.booking_id && <CardLink to={at(id, 'bookings', item.booking_id)}>{t('followUps.openBooking')}</CardLink>}
        {item.session_id && <CardLink to={at(id, 'conversations', item.session_id)}>{t('followUps.openConversation')}</CardLink>}
        {item.status === 'pending' && !asking && (
          <Button variant="secondary" size="sm" onClick={() => setAsking(true)}>
            {t('followUps.cancelIt')}
          </Button>
        )}
      </div>
      {item.status === 'pending' && asking && (
        <div role="alert" className="space-y-3 rounded-2xl bg-bad-soft p-4">
          <strong>{t('followUps.confirm')}</strong>
          <p className="text-ink-2">{t('followUps.confirmDetail', { who: whoOf(item) })}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="danger" loading={cancel.isPending} onClick={() => cancel.mutate()}>
              {t('followUps.confirmYes')}
            </Button>
            <Button variant="secondary" onClick={() => setAsking(false)}>
              {t('common.keepIt')}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
