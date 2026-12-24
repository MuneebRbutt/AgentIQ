import { useMutation, useQueryClient } from '@tanstack/react-query'
import { RotateCcw, SendHorizontal } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'

import { api, unwrap } from '../../../api/client'
import { useSessionQuery } from '../../../api/operations'
import { Bubble } from '../../../components/conversation/Bubble'
import { ReplyTimeline } from '../../../components/conversation/ReplyTimeline'
import { Button, Card, CardLink, Face, Field, IconButton, Input, Notice, choice, cx } from '../../../components/ui'
import { t } from '../../../i18n'
import { exchangesOf, type Exchange } from '../../../lib/exchanges'
import { MOOD_SOFT, MOOD_TEXT, moodWord } from '../../../lib/mood'
import { at } from '../../../lib/nav'
import { errorText } from '../../../lib/status'
import { buildTrace } from '../../../lib/trace'
import { useProfile } from '../profile-context'
import { SetupPage } from './SetupPage'

/** Talk to the assistant as a customer would, before anybody calls (FR-08-02). It is a real
 *  conversation: the same agents answer, and every reply shows how it was made (FR-10-02). */
export function TryPage() {
  const { id, config } = useProfile()
  const queryClient = useQueryClient()
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [phone, setPhone] = useState('')
  const [text, setText] = useState('')
  const [chosen, setChosen] = useState<number | null>(null)
  const session = useSessionQuery(id, sessionId)
  const exchanges = useMemo(() => (session.data ? exchangesOf(session.data) : []), [session.data])

  // The chat starts with the first message, so only opening this page leaves nothing behind.
  const send = useMutation({
    mutationFn: async (message: string) => {
      let current = sessionId
      if (!current) {
        const started = await unwrap(
          api.POST('/api/v1/profiles/{profile_id}/sessions', { params: { path: { profile_id: id } }, body: phone.trim() ? { customer_phone: phone.trim() } : {} }),
        )
        current = started.id
        setSessionId(current)
      }
      const path = { profile_id: id, session_id: current }
      const reply = await unwrap(api.POST('/api/v1/profiles/{profile_id}/sessions/{session_id}/messages', { params: { path }, body: { text: message } }))
      // Read back with what every step did and how long it took.
      const detail = await unwrap(api.GET('/api/v1/profiles/{profile_id}/sessions/{session_id}', { params: { path } }))
      queryClient.setQueryData(['session', id, current], detail)
      return reply
    },
    onMutate: () => setChosen(null),
    onError: (_, message) => setText(message),
    onSuccess: (reply) => {
      void queryClient.invalidateQueries({ queryKey: ['sessions', id] })
      void queryClient.invalidateQueries({ queryKey: ['bookings', id] })
      if (reply.handed_off) void queryClient.invalidateQueries({ queryKey: ['escalations', id] })
    },
  })

  const said = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // scrollTo is missing in some test pages.
    said.current?.scrollTo?.({ top: said.current.scrollHeight, behavior: 'smooth' })
  }, [exchanges.length, send.isPending])

  function submit(event: FormEvent) {
    event.preventDefault()
    const message = text.trim()
    if (!message || send.isPending) return
    setText('')
    send.mutate(message)
  }
  function again() {
    setSessionId(null)
    setChosen(null)
    setText('')
    send.reset()
  }

  const shown = exchanges[chosen ?? exchanges.length - 1]
  const status = session.data?.status ?? 'open'
  const service = config.services[0].name
  const ideas = [t('setup.try.ideas.price', { service }), t('setup.try.ideas.book', { service }), t('setup.try.ideas.hours'), t('setup.try.ideas.upset')]

  return (
    <SetupPage page="try">
      <div className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,1fr)_260px]">
        <Card flush className="flex flex-col">
          <div ref={said} role="log" aria-label={t('setup.pages.try.title')} className="flex max-h-[min(30rem,60vh)] min-h-72 flex-1 flex-col gap-4 overflow-y-auto p-5">
            <Bubble who="AgentIQ">{config.assistant.greeting}</Bubble>
            {exchanges.map((exchange, index) => (
              <Turn key={exchange.seq} exchange={exchange} on={exchange === shown} onChoose={() => setChosen(index)} />
            ))}
            {send.isPending && (
              <>
                <Bubble who={t('setup.try.you')} ours>
                  {send.variables}
                </Bubble>
                <Typing />
              </>
            )}
          </div>
          <div className="space-y-3 border-t border-line p-4 sm:px-5">
            {send.isError && <Notice>{errorText(send.error)}</Notice>}
            {status !== 'open' ? (
              <Notice tone={status === 'handed_off' ? 'warn' : 'info'} action={<Button size="sm" onClick={again}>{t('setup.try.again')}</Button>}>
                {status === 'handed_off' ? t('setup.try.over') : t('setup.try.closed')} <CardLink to={at(id, 'conversations', sessionId ?? '')}>{t('setup.try.see')}</CardLink>
              </Notice>
            ) : (
              <>
                {exchanges.length === 0 && !send.isPending && (
                  <div className="flex flex-wrap gap-2">
                    {ideas.map((idea) => (
                      <button key={idea} type="button" onClick={() => send.mutate(idea)} className={choice(false, 'text-start whitespace-normal!')}>
                        {idea}
                      </button>
                    ))}
                  </div>
                )}
                <form onSubmit={submit} className="flex items-center gap-2">
                  <Input aria-label={t('setup.try.message')} placeholder={t('setup.try.placeholder')} maxLength={2000} autoComplete="off" value={text} onChange={(event) => setText(event.target.value)} />
                  <IconButton type="submit" variant="primary" label={t('setup.try.send')} disabled={!text.trim() || send.isPending}>
                    <SendHorizontal aria-hidden className="size-4 rtl:-scale-x-100" />
                  </IconButton>
                </form>
                {exchanges.length > 0 ? (
                  <Button variant="ghost" size="sm" icon={<RotateCcw aria-hidden className="size-3.5" />} disabled={send.isPending} onClick={again}>
                    {t('setup.try.again')}
                  </Button>
                ) : (
                  <details>
                    <summary className="min-h-9 w-fit content-center text-[13px] font-semibold text-ink-2 hover:text-ink">{t('setup.try.from')}</summary>
                    <Field label={t('setup.try.fromLabel')} hideLabel className="mt-1 max-w-64">
                      {(props) => <input {...props} type="tel" placeholder="+92 300 1234567" value={phone} onChange={(event) => setPhone(event.target.value)} />}
                    </Field>
                  </details>
                )}
              </>
            )}
            <p className="text-[13px] text-ink-3">{t('setup.try.real')}</p>
          </div>
        </Card>
        <Sounded exchange={shown} handedOff={status === 'handed_off' && shown === exchanges[exchanges.length - 1]} />
      </div>
      <Card flush>
        {shown ? (
          <ReplyTimeline key={`${sessionId}-${shown.seq}`} trace={buildTrace(shown.reply?.data ?? {})} />
        ) : (
          <div className="p-6">
            <h2 className="text-[22px]">{t('setup.try.how')}</h2>
            <p className="text-ink-2">{t('setup.try.howDetail')}</p>
          </div>
        )}
      </Card>
    </SetupPage>
  )
}

/** Your message and its reply. Pressing it shows how that reply was made. */
function Turn({ exchange, on, onChoose }: { exchange: Exchange; on: boolean; onChoose: () => void }) {
  return (
    <>
      <Bubble who={t('setup.try.you')} ours>
        {exchange.said}
      </Bubble>
      {exchange.reply && (
        <Bubble
          who="AgentIQ"
          foot={
            <button type="button" aria-pressed={on} onClick={onChoose} className={cx('min-h-8 text-[13px] font-semibold', on ? 'text-ink' : 'text-link underline-offset-4 hover:underline')}>
              {t('conversations.made')}
            </button>
          }
        >
          {exchange.reply.text}
        </Bubble>
      )}
    </>
  )
}

function Typing() {
  return (
    <span role="status" className="flex h-11 w-fit items-center gap-1.5 rounded-2xl bg-surface-3 px-4">
      <span className="sr-only">{t('setup.try.typing')}</span>
      {[0, 160, 320].map((delay) => (
        <span key={delay} aria-hidden className="size-2 animate-typing rounded-full bg-ink-3" style={{ animationDelay: `${delay}ms` }} />
      ))}
    </span>
  )
}

function Sounded({ exchange, handedOff }: { exchange: Exchange | undefined; handedOff: boolean }) {
  const mood = exchange?.mood ?? 'calm'
  return (
    <section aria-label={t('setup.try.sounded')} aria-live="polite" className={cx('flex flex-col justify-center gap-3.5 rounded-2xl p-6 transition-colors duration-300', exchange ? MOOD_SOFT[mood] : 'bg-surface-2')}>
      <h2 className="text-[22px]">{t('setup.try.sounded')}</h2>
      {exchange ? (
        <>
          <Face mood={mood} className="size-26" />
          <div>
            <p className={cx('font-display text-[32px] leading-tight font-bold', MOOD_TEXT[mood])}>{exchange.mood ? moodWord(mood) : t('conversations.moodMissing')}</p>
            <p className="text-ink-2">{handedOff ? t('setup.try.teamAlerted') : t('setup.try.noAction')}</p>
          </div>
        </>
      ) : (
        <p className="text-ink-2">{t('setup.try.before')}</p>
      )}
    </section>
  )
}
