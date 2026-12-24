import { Mail, MessageSquare, MonitorSmartphone, Phone } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import type { ReactNode } from 'react'

import { cx } from '../../components/ui'

type NodeId = 'channels' | 'understand' | 'sentiment' | 'booking' | 'knowledge' | 'reply' | 'escalate' | 'followup'

type Detail = { title: string; body: string; tech: string; adr: string }

const DETAILS: Record<NodeId, Detail> = {
  channels: {
    title: 'Every channel becomes one request',
    body: 'A phone call, a text message, an email or the dashboard’s test console is turned into the same normalized request. The business it belongs to comes from the number or address that was contacted, never from what the customer says.',
    tech: 'Twilio voice and SMS · Whisper or Twilio speech · SMTP/IMAP email',
    adr: 'ADR-0010, ADR-0011',
  },
  understand: {
    title: 'Understand and plan',
    body: 'One structured model call finds the intents and the details in the message and splits a multi-part request into subtasks. Independent subtasks run in parallel; dependent ones run in order.',
    tech: 'LangGraph state graph per turn · any OpenAI-compatible LLM',
    adr: 'ADR-0005',
  },
  sentiment: {
    title: 'Sentiment on every message',
    body: 'Runs beside understanding, never after it. A clear complaint makes the profile’s escalation rule fire; an unsure reading is flagged for review instead of escalating.',
    tech: 'DistilBERT (multilingual, 3 labels) on the ONNX runtime',
    adr: 'ADR-0006',
  },
  booking: {
    title: 'Booking agent',
    body: 'Checks availability against the profile’s resources and rules, by the hour or by the night, then creates, changes or cancels bookings with a reference.',
    tech: 'PostgreSQL · booking events for follow-ups',
    adr: 'ADR-0003',
  },
  knowledge: {
    title: 'Knowledge agent',
    body: 'Answers from the business profile and the documents the owner uploaded. Below a confidence threshold it says it doesn’t know rather than guessing.',
    tech: 'ChromaDB, one collection per business · MiniLM embeddings',
    adr: 'ADR-0004',
  },
  reply: {
    title: 'One reply from many results',
    body: 'The agents’ results are written into a single answer in the business’s voice, then spoken, texted or emailed back. Every timing is stored with the turn, which is what the turn trace shows.',
    tech: 'Turn memory in PostgreSQL · OpenAI-compatible or Twilio TTS',
    adr: 'ADR-0005, ADR-0013',
  },
  escalate: {
    title: 'Escalation to a person',
    body: 'When an escalation rule fires, no agent task runs: the customer hears the hand-off message, an escalation opens on the dashboard and the team is notified.',
    tech: 'Escalation records · email and SMS notifications',
    adr: 'ADR-0006',
  },
  followup: {
    title: 'Follow-ups without a human trigger',
    body: 'Bookings and ended conversations leave events behind. A worker turns them into confirmations, reminders and feedback requests, retrying once on failure.',
    tech: 'PostgreSQL as the queue (SKIP LOCKED)',
    adr: 'ADR-0007',
  },
}

const CHANNELS: { icon: ReactNode; label: string }[] = [
  { icon: <Phone aria-hidden />, label: 'Phone call' },
  { icon: <MessageSquare aria-hidden />, label: 'SMS' },
  { icon: <Mail aria-hidden />, label: 'Email' },
  { icon: <MonitorSmartphone aria-hidden />, label: 'Test console' },
]

/** The turn graph as a row of stages; choosing a stage explains it underneath. */
export function Pipeline() {
  const [selected, setSelected] = useState<NodeId>('understand')
  const detail = DETAILS[selected]

  const node = (id: NodeId, label: string, sub: string, color?: string) => (
    <button
      type="button"
      aria-pressed={selected === id}
      onClick={() => setSelected(id)}
      onPointerEnter={() => setSelected(id)}
      className={cx(
        'group relative w-full rounded-xl border bg-surface px-3.5 py-3 text-start transition-[border-color,box-shadow,background-color] duration-200',
        selected === id ? 'border-brand shadow-pop' : 'border-line shadow-card hover:border-line-strong',
      )}
    >
      <span className="flex items-center gap-2">
        {color && <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: color }} />}
        <span className="text-[14px] font-semibold text-ink">{label}</span>
      </span>
      <span className="mt-0.5 block text-xs text-ink-3">{sub}</span>
    </button>
  )

  return (
    <div>
      {/* Animated signal-flow ribbon across the four stages */}
      <div className="mb-6 hidden overflow-hidden sm:block" aria-hidden>
        <svg viewBox="0 0 920 26" className="h-6 w-full">
          <path d="M 32 13 L 888 13" stroke="var(--line-strong)" strokeWidth="1.5" fill="none" />
          <path d="M 32 13 L 888 13" stroke="var(--brand)" strokeWidth="2" fill="none" className="flow-dash" />
          <circle cx="110" cy="13" r="4" fill="var(--brand)" />
          <circle cx="345" cy="13" r="4" fill="var(--series-3)" />
          <circle cx="575" cy="13" r="4" fill="var(--series-1)" />
          <circle cx="810" cy="13" r="4" fill="var(--series-4)" />
        </svg>
      </div>
      <div className="relative grid gap-4 lg:grid-cols-[1fr_1.1fr_1.1fr_1fr] lg:gap-0">
        <Column title="1 · Arrives">
          <div className="space-y-2">
            <button
              type="button"
              aria-pressed={selected === 'channels'}
              onClick={() => setSelected('channels')}
              onPointerEnter={() => setSelected('channels')}
              className={cx(
                'grid w-full grid-cols-2 gap-1.5 rounded-xl border bg-surface p-2 transition-[border-color,box-shadow]',
                selected === 'channels' ? 'border-brand shadow-pop' : 'border-line shadow-card hover:border-line-strong',
              )}
            >
              <span className="sr-only">Channels</span>
              {CHANNELS.map((channel) => (
                <span key={channel.label} className="flex items-center gap-1.5 px-1.5 py-1.5 text-xs font-medium text-ink-2 [&>svg]:size-3.5 [&>svg]:text-ink-3">
                  {channel.icon}
                  {channel.label}
                </span>
              ))}
            </button>
          </div>
        </Column>

        <Column title="2 · Understood">
          <div className="space-y-2">
            {node('understand', 'Understand', 'intents and subtasks', 'var(--brand)')}
            <p aria-hidden className="text-center text-[11px] text-ink-3">in parallel with</p>
            {node('sentiment', 'Sentiment check', 'every customer message', 'var(--series-3)')}
          </div>
        </Column>

        <Column title="3 · Acted on">
          <div className="space-y-2">
            {node('booking', 'Booking agent', 'slots, holds, changes', 'var(--series-1)')}
            {node('knowledge', 'Knowledge agent', 'documents and profile', 'var(--series-2)')}
            {node('escalate', 'Or: escalate', 'a person takes over', 'var(--bad)')}
          </div>
        </Column>

        <Column title="4 · Answered">
          <div className="space-y-2">
            {node('reply', 'Reply', 'one answer, every step timed')}
            <p aria-hidden className="text-center text-[11px] text-ink-3">then, outside the call</p>
            {node('followup', 'Follow-up agent', 'confirmations, reminders', 'var(--series-4)')}
          </div>
        </Column>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={selected}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6 grid gap-4 rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6 md:grid-cols-[1fr_16rem]"
          aria-live="polite"
        >
          <div>
            <h3 className="text-lg font-semibold tracking-[-0.01em] text-ink">{detail.title}</h3>
            <p className="mt-2 max-w-[62ch] text-[15px] leading-6 text-ink-2">{detail.body}</p>
          </div>
          <dl className="space-y-3 border-line text-[13px] md:border-s md:ps-5">
            <div>
              <dt className="text-xs text-ink-3">Built with</dt>
              <dd className="mt-0.5 text-ink-2">{detail.tech}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-3">Decision record</dt>
              <dd className="mt-0.5 font-mono text-xs text-brand">{detail.adr}</dd>
            </div>
          </dl>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="relative lg:px-3">
      <p className="mb-2 text-xs font-medium text-ink-3">{title}</p>
      {children}
    </div>
  )
}
