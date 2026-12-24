import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Bot, ExternalLink, PhoneCall, RotateCcw, SendHorizontal, Siren, UserRound, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link } from 'react-router'

import { api, unwrap, type Schemas } from '../../api/client'
import { agentColor } from '../../components/charts'
import { TurnTrace } from '../../components/trace/TurnTrace'
import { Button, Card, Field, IconButton, Notice, PageHeader, cx, useToast } from '../../components/ui'
import { formatMs, formatTime } from '../../lib/format'
import { errorText } from '../../lib/status'
import { agentName, buildTrace } from '../../lib/trace'
import { useProfile } from './useProfile'

type Reply = Schemas['MessageOut']
type NewLine = { role: 'assistant'; text: string; reply?: Reply } | { role: 'customer'; text: string }
type Line = NewLine & { id: number; at: string }

// Ready-made things to try. They are sent as real messages, so every one is a real test.
const PROMPTS = ['What are your opening hours?', "I'd like to make a booking", 'Can I cancel my booking?', "This is terrible, I want to speak to a manager"]

/** Talk to the assistant as a customer would, to try scenarios before going live (FR-08-02).
 *  Each reply can be opened to see which agents ran, what they did and how long it took. */
export function ConsolePage() {
  const profile = useProfile()
  const queryClient = useQueryClient()
  const toast = useToast()
  const [phone, setPhone] = useState('')
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [lines, setLines] = useState<Line[]>([])
  const [text, setText] = useState('')
  const [ended, setEnded] = useState<{ tone: 'info' | 'warn'; text: string } | null>(null)
  const nextId = useRef(1)
  const scroller = useRef<HTMLOListElement>(null)
  const path = { profile_id: profile.id }

  const push = (line: NewLine) => setLines((current) => [...current, { ...line, id: nextId.current++, at: new Date().toISOString() }])

  const start = useMutation({
    mutationFn: () =>
      unwrap(
        api.POST('/api/v1/profiles/{profile_id}/sessions', {
          params: { path },
          body: phone.trim() ? { customer_phone: phone.trim() } : {},
        }),
      ),
    onSuccess: (session) => {
      setSessionId(session.id)
      setLines([])
      push({ role: 'assistant', text: session.greeting })
      setEnded(null)
    },
  })

  const send = useMutation({
    mutationFn: (message: string) =>
      unwrap(
        api.POST('/api/v1/profiles/{profile_id}/sessions/{session_id}/messages', {
          params: { path: { ...path, session_id: sessionId ?? '' } },
          body: { text: message },
        }),
      ),
    onMutate: (message) => push({ role: 'customer', text: message }),
    onSuccess: (reply) => {
      push({ role: 'assistant', text: reply.reply, reply })
      if (reply.handed_off) {
        setEnded({ tone: 'warn', text: 'Handed over to your team: see Escalations. Start a new conversation to keep testing.' })
        void queryClient.invalidateQueries({ queryKey: ['escalations', profile.id] })
      }
      void queryClient.invalidateQueries({ queryKey: ['sessions', profile.id] })
    },
  })

  const close = useMutation({
    mutationFn: () =>
      unwrap(
        api.POST('/api/v1/profiles/{profile_id}/sessions/{session_id}/close', {
          params: { path: { ...path, session_id: sessionId ?? '' } },
        }),
      ),
    onSuccess: () => {
      setEnded({ tone: 'info', text: 'Conversation closed.' })
      toast.success('Conversation closed', 'Feedback follow-ups are scheduled as for a real customer.')
    },
  })

  useEffect(() => {
    const node = scroller.current
    // scrollTo is missing in some test DOMs.
    node?.scrollTo?.({ top: node.scrollHeight, behavior: 'smooth' })
  }, [lines.length, send.isPending])

  function submit(event?: FormEvent) {
    event?.preventDefault()
    const message = text.trim()
    if (!message || !sessionId || send.isPending) return
    setText('')
    send.mutate(message)
  }

  const replies = lines.flatMap((line) => (line.role === 'assistant' && line.reply ? [line.reply] : []))
  const lastReplyId = [...lines].reverse().find((line) => line.role === 'assistant' && line.reply)?.id

  return (
    <>
      <PageHeader
        title="Test console"
        description="Chat with your assistant the way a customer would. Conversations here are real: bookings are made and show up in the logs."
      />
      {!sessionId ? (
        <StartPanel phone={phone} onPhone={setPhone} busy={start.isPending} error={start.error} onStart={() => start.mutate()} />
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_19rem]">
          <section aria-label="Test conversation" className="flex h-[min(44rem,calc(100vh-13rem))] min-h-[28rem] flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-card">
            <div className="flex items-center gap-3 border-b border-line px-4 py-3">
              <span className="relative grid size-8 place-items-center rounded-full bg-brand-soft text-brand-ink dark:text-brand">
                <Bot aria-hidden className="size-4" />
                <span className={cx('absolute inset-e-0 bottom-0 size-2.5 rounded-full ring-2 ring-surface', ended ? 'bg-ink-3' : 'bg-good')} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-ink">{profile.name} assistant</p>
                <p className="text-xs text-ink-3">{ended ? 'Conversation ended' : send.isPending ? 'Typing…' : `Online${phone.trim() ? `, you are ${phone.trim()}` : ''}`}</p>
              </div>
              {!ended && (
                <Button size="sm" variant="ghost" icon={<X aria-hidden className="size-3.5" />} loading={close.isPending} onClick={() => close.mutate()}>
                  Close conversation
                </Button>
              )}
              <Button size="sm" variant="secondary" icon={<RotateCcw aria-hidden className="size-3.5" />} onClick={() => setSessionId(null)}>
                New conversation
              </Button>
            </div>
            <ol ref={scroller} aria-label="Conversation" aria-live="polite" className="flex-1 space-y-4 overflow-y-auto bg-[radial-gradient(var(--line)_1px,transparent_1px)] bg-[size:18px_18px] px-4 py-5">
              {lines.map((line) => (
                <Bubble key={line.id} line={line} openTrace={line.id === lastReplyId} />
              ))}
              {send.isPending && (
                <li className="flex items-end gap-2">
                  <Avatar role="assistant" />
                  <span role="status" className="flex h-9 items-center gap-1 rounded-2xl rounded-es-md border border-line bg-surface px-3.5">
                    <span className="sr-only">The assistant is replying…</span>
                    {[0, 150, 300].map((delay) => (
                      <span key={delay} aria-hidden className="size-1.5 animate-bounce rounded-full bg-ink-3" style={{ animationDelay: `${delay}ms` }} />
                    ))}
                  </span>
                </li>
              )}
            </ol>
            <div className="border-t border-line bg-surface p-3">
              {send.isError && <Notice className="mb-3">{errorText(send.error)}</Notice>}
              {ended ? (
                <Notice
                  tone={ended.tone}
                  action={
                    ended.tone === 'warn' ? (
                      <Link to={`/app/profiles/${profile.id}/escalations`} className="text-[13px] font-medium text-ink underline underline-offset-2">
                        Open escalations
                      </Link>
                    ) : undefined
                  }
                >
                  {ended.text}
                </Notice>
              ) : (
                <>
                  {lines.length <= 1 && (
                    <div className="mb-2.5 flex flex-wrap gap-1.5">
                      {PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          disabled={send.isPending}
                          onClick={() => send.mutate(prompt)}
                          className="rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink-2 transition-colors hover:border-brand hover:text-ink disabled:opacity-50"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  )}
                  <form onSubmit={submit} className="flex items-end gap-2">
                    <label htmlFor="console-message" className="sr-only">
                      Message
                    </label>
                    <textarea
                      id="console-message"
                      rows={1}
                      className="max-h-32 min-h-10 flex-1 resize-none rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-3 focus:border-brand focus:bg-surface focus:ring-3 focus:ring-brand/15 focus:outline-none"
                      value={text}
                      placeholder="Type as the customer… (Enter to send)"
                      onChange={(e) => setText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault()
                          submit()
                        }
                      }}
                    />
                    <IconButton type="submit" variant="primary" label="Send" className="size-10 rounded-xl" disabled={send.isPending || !text.trim()}>
                      <SendHorizontal aria-hidden className="size-4" />
                    </IconButton>
                  </form>
                </>
              )}
            </div>
          </section>
          <SessionPanel profileId={profile.id} sessionId={sessionId} phone={phone} replies={replies} />
        </div>
      )}
    </>
  )
}

function Avatar({ role }: { role: Line['role'] }) {
  return (
    <span aria-hidden className={cx('grid size-7 shrink-0 place-items-center rounded-full', role === 'assistant' ? 'bg-brand-soft text-brand-ink dark:text-brand' : 'bg-surface-3 text-ink-2')}>
      {role === 'assistant' ? <Bot className="size-3.5" /> : <UserRound className="size-3.5" />}
    </span>
  )
}

function Bubble({ line, openTrace }: { line: Line; openTrace: boolean }) {
  const customer = line.role === 'customer'
  return (
    <li className={cx('flex animate-pop-in items-end gap-2', customer && 'flex-row-reverse')}>
      <Avatar role={line.role} />
      <div className={cx('flex max-w-[min(36rem,88%)] flex-col', customer ? 'items-end' : 'items-start')}>
        <div
          className={cx(
            'rounded-2xl px-3.5 py-2.5 text-sm leading-6 shadow-card',
            customer ? 'rounded-ee-md bg-brand text-on-brand' : 'rounded-es-md border border-line bg-surface text-ink',
          )}
        >
          <span className="sr-only">{customer ? 'Customer: ' : 'Assistant: '}</span>
          <p className="whitespace-pre-wrap">{line.text}</p>
        </div>
        <span className="mt-1 px-1 text-2xs text-ink-3">{formatTime(line.at)}</span>
        {line.role === 'assistant' && line.reply && (
          <div className="w-full min-w-[min(30rem,80vw)]">
            <TurnTrace data={line.reply} defaultOpen={openTrace} />
          </div>
        )}
      </div>
    </li>
  )
}

function StartPanel({
  phone,
  onPhone,
  busy,
  error,
  onStart,
}: {
  phone: string
  onPhone: (value: string) => void
  busy: boolean
  error: unknown
  onStart: () => void
}) {
  return (
    <Card className="mx-auto max-w-xl">
      <div className="flex flex-col items-center px-2 pt-4 pb-2 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-brand-soft text-brand-ink dark:text-brand">
          <PhoneCall aria-hidden className="size-6" />
        </span>
        <h3 className="mt-4 text-base font-semibold text-ink">Start a test conversation</h3>
        <p className="mt-1 max-w-sm text-[13px] text-ink-2">
          You play the customer. Under each reply you can open its trace: which agents ran, what each did and how long every step took.
        </p>
        <form
          className="mt-6 flex w-full flex-col items-stretch gap-3 text-start sm:flex-row sm:items-end"
          onSubmit={(e) => {
            e.preventDefault()
            onStart()
          }}
        >
          <Field label="Pretend to call from" aside="Optional" hint="Lets you test bookings and follow-ups for this number." className="flex-1">
            {(props) => <input {...props} type="tel" value={phone} placeholder="+92 300 1234567" onChange={(e) => onPhone(e.target.value)} />}
          </Field>
          <Button type="submit" loading={busy} className="sm:mb-6">
            Start a conversation
          </Button>
        </form>
        {error != null && <Notice className="mt-2 w-full text-start">{errorText(error)}</Notice>}
      </div>
    </Card>
  )
}

/** Running figures for this test conversation. */
function SessionPanel({ profileId, sessionId, phone, replies }: { profileId: string; sessionId: string; phone: string; replies: Reply[] }) {
  const times = replies.map((reply) => buildTrace(reply).total).filter((ms) => ms > 0)
  const average = times.length ? times.reduce((a, b) => a + b, 0) / times.length : null
  const agentRuns = new Map<string, number>()
  for (const reply of replies) for (const result of reply.results) agentRuns.set(result.agent, (agentRuns.get(result.agent) ?? 0) + 1)
  const escalated = replies.some((reply) => reply.handed_off)

  return (
    <aside className="space-y-4">
      <Card title="This conversation">
        <dl className="divide-y divide-line text-[13px]">
          <Row label="Customer">{phone.trim() || 'No number'}</Row>
          <Row label="Replies">{replies.length}</Row>
          <Row label="Average reply">{formatMs(average)}</Row>
          <Row label="Fastest / slowest">{times.length ? `${formatMs(Math.min(...times))} / ${formatMs(Math.max(...times))}` : '—'}</Row>
          <Row label="Escalated">{escalated ? <span className="inline-flex items-center gap-1 text-bad"><Siren aria-hidden className="size-3.5" />Yes</span> : 'No'}</Row>
        </dl>
        <Link to={`/app/profiles/${profileId}/conversations/${sessionId}`} className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-brand-ink hover:underline dark:text-brand">
          Open in logs
          <ExternalLink aria-hidden className="size-3.5" />
        </Link>
      </Card>
      <Card title="Agents used">
        {agentRuns.size === 0 ? (
          <p className="text-[13px] text-ink-3">No agent has run yet. Ask about a booking or your services.</p>
        ) : (
          <ul className="space-y-2">
            {[...agentRuns].map(([agent, count]) => (
              <li key={agent} className="flex items-center gap-2 text-[13px]">
                <span aria-hidden className="size-2.5 rounded-sm" style={{ background: agentColor(agent) }} />
                <span className="text-ink-2">{agentName(agent)}</span>
                <span className="ms-auto font-medium tabular-nums">{count}×</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </aside>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <dt className="text-ink-3">{label}</dt>
      <dd className="font-medium text-ink tabular-nums">{children}</dd>
    </div>
  )
}
