// The turn trace: what happened behind one assistant reply, as a waterfall on a shared
// millisecond axis: understanding and the sentiment check side by side, the agents that
// ran and what each did, then the reply (FR-08-03, FR-10-02). It is the dashboard's
// window into the multi-agent pipeline.
import { BookOpen, BrainCircuit, CalendarCheck, ChevronDown, Ear, HeartPulse, MessageSquareText, Save, Send, Timer } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useId, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

import { formatMs, humanize } from '../../lib/format'
import { labelFor } from '../../lib/status'
import { buildTrace, type Lane, type TurnData } from '../../lib/trace'
import { agentColor } from '../charts'
import { Badge, StatusPill, cx } from '../ui'

const REASONS: Record<string, string> = {
  negative_sentiment: 'Upset customer',
  keyword: 'Escalation keyword',
  repeated_negative: 'Unhappy for several messages',
  unclear: 'Not understood',
}

function laneIcon(lane: Lane): ReactNode {
  const className = 'size-3.5'
  if (lane.kind === 'speech') return <Ear aria-hidden className={className} />
  if (lane.kind === 'understand') return <BrainCircuit aria-hidden className={className} />
  if (lane.kind === 'reply') return <MessageSquareText aria-hidden className={className} />
  if (lane.kind === 'other') return <Save aria-hidden className={className} />
  if (lane.agent === 'booking') return <CalendarCheck aria-hidden className={className} />
  if (lane.agent === 'knowledge') return <BookOpen aria-hidden className={className} />
  if (lane.agent === 'sentiment') return <HeartPulse aria-hidden className={className} />
  return <Send aria-hidden className={className} />
}

function laneColor(lane: Lane): string {
  if (lane.agent) return agentColor(lane.agent)
  if (lane.kind === 'reply') return 'var(--brand)'
  if (lane.kind === 'other') return 'var(--line-strong)'
  return 'var(--ink-3)'
}

/** One line under a reply: outcome, agents that ran, time; expands into the waterfall. */
export function TurnTrace({ data, defaultOpen = false }: { data: TurnData; defaultOpen?: boolean }) {
  const trace = useMemo(() => buildTrace(data), [data])
  const [open, setOpen] = useState(defaultOpen)
  const panel = useId()
  const agents = trace.lanes.filter((lane) => lane.kind === 'agent')
  if (trace.lanes.length === 0 && !trace.outcome) return null

  return (
    <div className="mt-2">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => setOpen((value) => !value)}
        className="group flex w-full flex-wrap items-center gap-1.5 rounded-md py-1 text-start text-xs text-ink-3 hover:text-ink"
      >
        <ChevronDown aria-hidden className={cx('size-3.5 transition-transform', !open && '-rotate-90')} />
        <span className="font-medium">{open ? 'Hide trace' : 'Show trace'}</span>
        {trace.outcome && <StatusPill status={trace.outcome} />}
        {agents.map((lane) => (
          <span key={lane.id} className="inline-flex items-center gap-1 rounded-full border border-line px-1.5 py-px text-2xs text-ink-2">
            <span aria-hidden className="size-1.5 rounded-full" style={{ background: laneColor(lane) }} />
            {lane.label.replace(/ agent$/, '')}
          </span>
        ))}
        {trace.total > 0 && (
          <span className="ms-auto inline-flex items-center gap-1 tabular-nums">
            <Timer aria-hidden className="size-3" />
            {formatMs(trace.total)} in total
          </span>
        )}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panel}
            initial={{ opacity: 0, height: 0, y: -4 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -4 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-2 rounded-xl border border-line bg-surface p-4 text-ink shadow-card">
              <TraceHeader trace={trace} />
              {trace.lanes.length > 0 ? <Waterfall lanes={trace.lanes} total={trace.total} /> : <p className="text-xs text-ink-3">No timings were stored for this reply.</p>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function TraceHeader({ trace }: { trace: ReturnType<typeof buildTrace> }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      {trace.outcome && (
        <span className="text-xs text-ink-3">
          Outcome <StatusPill status={trace.outcome} />
        </span>
      )}
      {trace.sentiment && (
        <span className="text-xs text-ink-3">
          Customer sounded{' '}
          <StatusPill
            status={trace.sentiment.label}
            label={`${humanize(trace.sentiment.label)}${trace.sentiment.confidence !== undefined ? ` · ${Math.round(trace.sentiment.confidence * 100)}%` : ''}${trace.sentiment.unsure ? ' (unsure)' : ''}`}
          />
        </span>
      )}
      {trace.escalation.length > 0 && <Badge tone="bad">Escalated: {trace.escalation.map((reason) => REASONS[reason] ?? humanize(reason)).join(', ')}</Badge>}
      <span className="ms-auto text-xs text-ink-3">
        Total <strong className="font-semibold text-ink tabular-nums">{formatMs(trace.total)}</strong>
      </span>
    </div>
  )
}

function Waterfall({ lanes, total }: { lanes: Lane[]; total: number }) {
  const scale = total > 0 ? total : 1
  const ticks = [0, 0.25, 0.5, 0.75, 1]
  return (
    <div>
      <ol className="space-y-1" aria-label="Stages of this reply">
        {lanes.map((lane, index) => (
          <li key={lane.id} className="grid grid-cols-[minmax(7.5rem,11rem)_1fr_4rem] items-center gap-3">
            <span className="flex min-w-0 items-center gap-1.5 text-xs text-ink-2">
              <span className="grid size-5 shrink-0 place-items-center rounded-md text-white" style={{ background: laneColor(lane) }}>
                {laneIcon(lane)}
              </span>
              <span className="truncate">{lane.label}</span>
            </span>
            <span className="relative h-5 rounded bg-surface-2">
              {ticks.slice(1, -1).map((tick) => (
                <span key={tick} aria-hidden className="absolute inset-y-0 w-px bg-line" style={{ insetInlineStart: `${tick * 100}%` }} />
              ))}
              {lane.duration > 0 && (
                <span
                  className={cx('absolute inset-y-1 origin-left animate-grow-x rtl:origin-right rounded-[3px]', lane.kind === 'other' && 'bg-[repeating-linear-gradient(135deg,var(--line-strong)_0_3px,transparent_3px_6px)]')}
                  style={{
                    insetInlineStart: `${(lane.start / scale) * 100}%`,
                    width: `max(${(lane.duration / scale) * 100}%, 3px)`,
                    background: lane.kind === 'other' ? undefined : laneColor(lane),
                    animationDelay: `${Math.min(index * 70, 600)}ms`,
                  }}
                  title={`${lane.label}: ${formatMs(lane.duration)}, from ${formatMs(lane.start)}`}
                />
              )}
            </span>
            <span className="text-end text-xs font-medium text-ink tabular-nums">{lane.duration > 0 ? formatMs(lane.duration) : '—'}</span>
            {lane.kind === 'agent' && (lane.status || lane.message) && (
              <p className="col-span-3 mb-1.5 ms-6.5 flex flex-wrap items-baseline gap-1.5 text-xs text-ink-2">
                {lane.status && <StatusPill status={lane.status} label={labelFor(lane.status)} />}
                {lane.message && <span>{lane.message}</span>}
              </p>
            )}
          </li>
        ))}
      </ol>
      <div className="mt-2 grid grid-cols-[minmax(7.5rem,11rem)_1fr_4rem] gap-3">
        <span />
        <span className="flex justify-between text-2xs text-ink-3 tabular-nums">
          {ticks.map((tick) => (
            <span key={tick}>{formatMs(tick * total)}</span>
          ))}
        </span>
        <span />
      </div>
      <p className="mt-3 text-2xs text-ink-3">
        Each stage is timed on its own; bars are placed in the order the orchestrator runs them, with agents that run together starting at the same point.
      </p>
    </div>
  )
}
