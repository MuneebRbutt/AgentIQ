import { ArrowRight, CalendarCheck, MessageSquareText, Pause, PhoneIncoming, Play, RotateCcw, Siren } from 'lucide-react'
import { motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'

import { HeroMesh } from '../../components/motion/HeroMesh'
import { cx } from '../../components/ui'
import { AGENTS, STEPS, type AgentKey, type Note, type Step, type TraceLane } from './callScript'

// The stage is always the dark switchboard, whatever the dashboard theme, so it pins the
// dark values of the brand and series colours (the same ones the login illustration uses).
const STAGE_VARS = {
  '--brand': '#3cc4ae',
  '--series-1': '#4b9bf2',
  '--series-2': '#ef7a3d',
  '--series-3': '#19c29f',
  '--series-4': '#e3a21a',
} as CSSProperties

const TONES: Record<string, string> = {
  good: 'border-[#4cc38a]/35 text-[#8fe0b5]',
  warn: 'border-[#e5a93b]/40 text-[#f2c879]',
  bad: 'border-[#f0716a]/45 text-[#f7a19b]',
  info: 'border-white/15 text-[#c6dcd7]',
}

const STEP_SECONDS = 7
const reducedMotion = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function colorOf(agent: AgentKey | 'reply') {
  return agent === 'reply' ? '#c6dcd7' : (AGENTS.find((item) => item.key === agent)?.color ?? 'var(--brand)')
}

function clock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

/** The call, read turn by turn, with the orchestrator's working in the margin. Scrolling
 *  reveals each step; "Play the call" walks through them on its own. */
export function CallStage() {
  // How many steps have been reached (1 = the first caller message), and the one in focus.
  const [reached, setReached] = useState(() => (typeof IntersectionObserver === 'undefined' ? STEPS.length : 1))
  const [focus, setFocus] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [typing, setTyping] = useState(false)
  const rows = useRef<(HTMLLIElement | null)[]>([])
  const playingRef = useRef(false)
  const after = useRef<HTMLDivElement>(null)

  const reach = useCallback((index: number) => {
    setReached((current) => Math.max(current, index + 1))
    setFocus(index)
  }, [])

  // Reading without pressing play: a step is reached once it scrolls into the reading zone.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        if (playingRef.current) return
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const index = Number((entry.target as HTMLElement).dataset.step)
          reach(index)
        }
      },
      { rootMargin: '-35% 0px -40% 0px' },
    )
    rows.current.forEach((row) => row && observer.observe(row))
    return () => observer.disconnect()
  }, [reach])

  // Playing: one step at a time, AgentIQ "typing" before each of its replies.
  useEffect(() => {
    playingRef.current = playing
    if (!playing) return
    const instant = reducedMotion()
    let index = 0
    let timer: number

    const advance = () => {
      if (index >= STEPS.length) {
        setPlaying(false)
        after.current?.scrollIntoView?.({ behavior: instant ? 'auto' : 'smooth', block: 'center' })
        return
      }
      const step = STEPS[index]
      const show = () => {
        setTyping(false)
        setReached(index + 1)
        setFocus(index)
        rows.current[index]?.scrollIntoView?.({ behavior: instant ? 'auto' : 'smooth', block: 'center' })
        index += 1
        timer = window.setTimeout(advance, instant ? 600 : 2600)
      }
      if (step.speaker === 'agentiq' && !instant) {
        setTyping(true)
        rows.current[index]?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
        timer = window.setTimeout(show, 1100)
      } else show()
    }
    timer = window.setTimeout(advance, 250)
    return () => window.clearTimeout(timer)
  }, [playing])

  const current = STEPS[focus]
  const events = STEPS.slice(0, reached).flatMap((step) => (step.note.event ? [step.note.event] : []))
  const used = (key: AgentKey) => STEPS.slice(0, reached).filter((step) => step.note.agents.includes(key)).length
  const done = reached >= STEPS.length && !playing

  return (
    <section id="call" aria-labelledby="hero-title" style={STAGE_VARS} className="obsidian-stage stage-grid relative isolate overflow-x-clip border-b border-white/10">
      <HeroMesh />
      <div className="mx-auto grid max-w-[1320px] gap-10 px-5 pt-8 pb-20 sm:px-8 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:gap-16 lg:pt-14 lg:pb-28">
        {/* The switchboard: what the call has set in motion so far. */}
        <div>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#3ac8b2]/30 bg-[#3ac8b2]/10 px-3 py-1 text-xs font-medium text-[#8ee8da]"
          >
            <span aria-hidden className="relative flex size-2">
              <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#3ac8b2]" />
              <span className="relative inline-flex size-2 rounded-full bg-[#3ac8b2]" />
            </span>
            Multi-Agent Customer Support · FYP 2026
          </motion.div>
          <motion.h1
            id="hero-title"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="text-[clamp(2.1rem,4.6vw,3.6rem)] leading-[1.02] font-semibold tracking-[-0.035em] text-balance"
          >
            One call. Four agents. <span className="text-[#5ad8c4]">Every step on the record.</span>
          </motion.h1>
          <p className="mt-4 max-w-[34ch] text-[15px] leading-6 text-[#a9c9c2] sm:mt-5 sm:text-[17px] sm:leading-7">
            AgentIQ answers the phone for hotels, clinics and restaurants. An orchestrator splits each request and hands it to specialist agents, and you can read exactly what each one did.
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5 sm:mt-7 sm:gap-3">
            <Link
              id="primary-cta"
              to="/login"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#3cc4ae] px-4 text-sm font-semibold sm:h-11 sm:px-5 sm:text-[15px] text-[#06231e] transition-[background-color,transform] hover:bg-[#5ad3bf] active:translate-y-px"
            >
              Open the dashboard
              <ArrowRight aria-hidden className="size-4" />
            </Link>
            <button
              type="button"
              onClick={() => {
                if (!playing) {
                  setReached(0)
                  setFocus(0)
                }
                setPlaying(!playing)
              }}
              aria-pressed={playing}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/20 px-4 text-sm font-medium sm:h-11 sm:px-5 sm:text-[15px] text-[#e6f4f1] transition-colors hover:border-white/40 hover:bg-white/5"
            >
              {playing ? <Pause aria-hidden className="size-4" /> : done ? <RotateCcw aria-hidden className="size-4" /> : <Play aria-hidden className="size-4" />}
              {playing ? 'Pause' : done ? 'Play it again' : 'Play the call'}
            </button>
          </div>

          <SwitchboardPanel className="mt-10 hidden lg:sticky lg:top-24 lg:block" focusAgents={current.note.agents} reached={reached} events={events} used={used} playing={playing} />
        </div>

        {/* The call itself. */}
        <div id="call-card" className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/10 pb-4">
            <span className="grid size-9 place-items-center rounded-full bg-[#3cc4ae]/15 text-[#3cc4ae]">
              <PhoneIncoming aria-hidden className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[15px] font-semibold">Grand Lahore Hotel</p>
              <p className="text-xs text-[#8fb5ae]">Incoming call, answered by AgentIQ</p>
            </div>
            <span className="ms-auto rounded-full border border-white/15 px-2.5 py-1 text-xs text-[#a9c9c2]">Sample call · synthetic data</span>
          </div>

          <ol className="mt-6 space-y-6 md:mt-8 md:space-y-8">
            {STEPS.map((step, index) => (
              <StepRow
                key={step.id}
                ref={(node) => {
                  rows.current[index] = node
                }}
                index={index}
                step={step}
                reached={index < reached}
                focused={index === focus && index < reached}
                typing={typing && index === reached}
              />
            ))}
          </ol>

          <div
            ref={after}
            aria-live="polite"
            className={cx(
              'mt-10 rounded-2xl border transition-[border-color,background-color,opacity] duration-500',
              done ? 'border-[#3cc4ae]/45 bg-[#0f302b] opacity-100' : 'border-white/10 bg-white/[0.02] opacity-60',
            )}
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-white/10 px-5 py-3">
              <p className="text-[13px] font-semibold">After the call, on the operator dashboard</p>
              <span className="text-xs text-[#8fb5ae]">Grand Lahore Hotel</span>
              <Link to="/login" className="ms-auto inline-flex items-center gap-1 text-xs font-medium text-[#3cc4ae] underline-offset-4 hover:underline">
                Log in to see the real screens
                <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            </div>
            <ul className="divide-y divide-white/10">
              <li className={cx('grid gap-2 px-5 py-4 sm:grid-cols-[auto_1fr_auto] sm:items-center sm:gap-4', done && 'animate-pop-in')}>
                <span className="flex items-center gap-2 text-xs font-medium text-[#f7a19b]">
                  <Siren aria-hidden className="size-4" />
                  Waiting for a call-back
                </span>
                <span className="min-w-0 text-sm text-[#c6dcd7]">
                  <span className="font-semibold text-[#e6f4f1]">Ahmed Raza</span> · “Your airport shuttle never showed up…” · negative 0.93
                </span>
                <span className="inline-flex h-8 w-fit items-center gap-1.5 rounded-md bg-[#3cc4ae] px-2.5 text-xs font-semibold text-[#06231e]">
                  <PhoneIncoming aria-hidden className="size-3.5" />
                  Call back
                </span>
              </li>
              <li className={cx('grid gap-2 px-5 py-4 sm:grid-cols-[auto_1fr_auto] sm:items-center sm:gap-4', done && 'animate-pop-in')} style={{ animationDelay: '120ms' }}>
                <span className="flex items-center gap-2 text-xs font-medium text-[#8fe0b5]">
                  <CalendarCheck aria-hidden className="size-4" />
                  Booking confirmed
                </span>
                <span className="text-sm text-[#c6dcd7]">
                  <span className="font-semibold text-[#e6f4f1]">GLH-4821</span> · Deluxe room, Friday to Sunday
                </span>
                <span className="flex items-center gap-1.5 text-xs text-[#a9c9c2]">
                  <MessageSquareText aria-hidden className="size-3.5" />
                  SMS confirmation queued
                </span>
              </li>
            </ul>
            <p className="border-t border-white/10 px-5 py-3 text-xs text-[#8fb5ae]">
              The conversation and its turn trace are kept too. None of this was set up in code: it all comes from the hotel’s business profile.
            </p>
          </div>
          <SwitchboardPanel className="mt-6 lg:hidden" focusAgents={current.note.agents} reached={reached} events={events} used={used} playing={playing} />
        </div>
      </div>
    </section>
  )
}

type Event = { label: string; tone: 'good' | 'info' | 'bad' }

/** What the call has set in motion so far: which agents are working and what the team
 *  will find on the dashboard. */
function SwitchboardPanel({
  className,
  focusAgents,
  reached,
  events,
  used,
  playing,
}: {
  className: string
  focusAgents: AgentKey[]
  reached: number
  events: Event[]
  used: (key: AgentKey) => number
  playing: boolean
}) {
  return (
      <div className={cx('rounded-2xl border border-white/12 bg-[#0a211e]/85 p-4 backdrop-blur-md', className)}>
            <div className="flex items-center justify-between px-1 text-xs text-[#91b6af]">
              <span className="flex items-center gap-2">
                <span className="font-semibold tracking-wide uppercase">Switchboard</span>
                <span aria-hidden className="flex h-3 items-end gap-[2px]">
                  <span className={cx('h-3 w-[2px] rounded-full bg-[#3ac8b2]', playing ? 'animate-eq-bar' : 'opacity-40')} />
                  <span className={cx('h-2 w-[2px] rounded-full bg-[#3ac8b2]', playing ? 'animate-eq-bar' : 'opacity-40')} style={{ animationDelay: '180ms' }} />
                  <span className={cx('h-3 w-[2px] rounded-full bg-[#3ac8b2]', playing ? 'animate-eq-bar' : 'opacity-40')} style={{ animationDelay: '320ms' }} />
                </span>
              </span>
              <span className="font-mono tabular-nums" aria-label={`Call time ${clock(reached * STEP_SECONDS)}`}>
                {clock(reached * STEP_SECONDS)}
              </span>
            </div>
            <ul className="mt-3 space-y-1">
              {AGENTS.map((agent) => {
                const lit = focusAgents.includes(agent.key) && reached > 0
                const count = used(agent.key)
                return (
                  <li
                    key={agent.key}
                    className={cx(
                      'flex items-center gap-3 rounded-lg px-2.5 py-2 transition-[background-color] duration-300',
                      lit ? 'bg-white/[0.08]' : 'bg-transparent',
                    )}
                  >
                    <span className="relative grid size-3 place-items-center">
                      {lit && <span aria-hidden className="animate-pulse-ring absolute inset-0 rounded-full" style={{ background: agent.color }} />}
                      <span
                        className={cx('relative size-2.5 rounded-full transition-opacity duration-300', lit ? 'opacity-100' : 'opacity-30')}
                        style={{ background: agent.color }}
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cx('block text-[13px] font-medium transition-colors', lit ? 'text-[#e6f4f1]' : 'text-[#a9c9c2]')}>{agent.label}</span>
                      <span className="block text-xs text-[#7fa39c]">{agent.role}</span>
                    </span>
                    <span className="font-mono text-xs text-[#8fb5ae] tabular-nums" aria-label={`${count} steps`}>
                      {count}
                    </span>
                  </li>
                )
              })}
            </ul>
            <div className="mt-3 border-t border-white/10 px-1 pt-3" aria-live="polite">
              {events.length === 0 ? (
                <p className="text-xs text-[#7fa39c]">Nothing for your team to do yet.</p>
              ) : (
                <ul className="space-y-1.5">
                  {events.map((event) => (
                    <li key={event.label} className="flex animate-pop-in items-center gap-2 text-xs text-[#c6dcd7]">
                      {event.tone === 'bad' ? (
                        <Siren aria-hidden className="size-3.5 text-[#f7a19b]" />
                      ) : (
                        <CalendarCheck aria-hidden className="size-3.5 text-[#8fe0b5]" />
                      )}
                      {event.label}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
  )
}

function StepRow({
  ref,
  index,
  step,
  reached,
  focused,
  typing,
}: {
  ref: (node: HTMLLIElement | null) => void
  index: number
  step: Step
  reached: boolean
  focused: boolean
  typing: boolean
}) {
  const caller = step.speaker === 'caller'
  return (
    <li ref={ref} data-step={index} className="grid gap-3 md:grid-cols-[minmax(0,1fr)_17.5rem] md:gap-8">
      <div className={cx('flex flex-col', caller ? 'items-start' : 'items-end')}>
        <p className={cx('mb-1.5 text-xs font-medium tracking-wide transition-colors', reached ? 'text-[#8fb5ae]' : 'text-[#5d7f78]')}>{caller ? 'Caller' : 'AgentIQ'}</p>
        {typing ? (
          <span role="status" className="flex h-12 items-center gap-1.5 rounded-2xl rounded-se-md bg-[#3cc4ae]/20 px-5">
            <span className="sr-only">AgentIQ is replying</span>
            {[0, 1, 2].map((dot) => (
              <span key={dot} aria-hidden className="size-1.5 animate-shimmer rounded-full bg-[#3cc4ae]" style={{ animationDelay: `${dot * 140}ms` }} />
            ))}
          </span>
        ) : (
          <p
            className={cx(
              'max-w-[32rem] rounded-2xl px-4.5 py-3.5 text-[15px] leading-6 transition-[opacity,background-color,color,transform] duration-500',
              caller ? 'rounded-ss-md border border-white/12 bg-white/[0.06]' : 'rounded-se-md',
              !caller && (reached ? 'bg-[#3cc4ae] text-[#06231e]' : 'bg-[#3cc4ae]/15 text-[#e6f4f1]'),
              reached ? 'opacity-100' : 'opacity-40',
              focused && 'scale-[1.01]',
            )}
          >
            {step.text}
          </p>
        )}
      </div>
      <Annotation note={step.note} reached={reached} focused={focused} />
    </li>
  )
}

function Annotation({ note, reached, focused }: { note: Note; reached: boolean; focused: boolean }) {
  return (
    <aside
      aria-label={`What happened: ${note.title}`}
      className={cx(
        'relative self-start rounded-xl border p-4 transition-[border-color,background-color,opacity] duration-500 md:mt-6',
        'md:before:absolute md:before:top-5 md:before:-inset-s-8 md:before:w-6 md:before:border-t md:before:border-dashed md:before:border-white/20',
        focused ? 'border-[#3cc4ae]/45 bg-[#0f302b]' : 'border-white/10 bg-white/[0.025]',
        reached ? 'opacity-100' : 'opacity-50',
      )}
    >
      <div className="flex items-center gap-1.5">
        {note.agents.map((agent) => (
          <span key={agent} aria-hidden className="size-2 rounded-full" style={{ background: colorOf(agent) }} />
        ))}
        <p className="ms-1 text-[13px] leading-5 font-semibold text-[#e6f4f1]">{note.title}</p>
      </div>
      <div className={cx('grid transition-[grid-template-rows] duration-500', reached ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
        <div className="overflow-hidden">
          <p className="mt-2 text-[13px] leading-5 text-[#a9c9c2]">{note.body}</p>
          {note.chips && (
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {note.chips.map((chip) => (
                <li key={chip.label} className={cx('rounded-md border px-1.5 py-0.5 font-mono text-[11px]', TONES[chip.tone ?? 'info'])}>
                  {chip.label}
                </li>
              ))}
            </ul>
          )}
          {note.trace && reached && <MiniTrace lanes={note.trace} />}
          {note.event && (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-[#c6dcd7]">
              <MessageSquareText aria-hidden className="size-3.5 text-[#8fb5ae]" />
              On the dashboard: {note.event.label}
            </p>
          )}
        </div>
      </div>
    </aside>
  )
}

function MiniTrace({ lanes }: { lanes: TraceLane[] }) {
  const total = Math.max(...lanes.map((lane) => lane.start + lane.duration))
  return (
    <figure className="mt-3">
      <ul className="space-y-1">
        {lanes.map((lane, index) => (
          <li key={lane.label} className="grid grid-cols-[5.5rem_1fr] items-center gap-2">
            <span className="truncate text-[11px] text-[#8fb5ae]">{lane.label}</span>
            <span className="relative h-2">
              <span
                className="absolute inset-y-0 origin-left animate-grow-x rtl:origin-right rounded-full"
                style={{
                  insetInlineStart: `${(lane.start / total) * 100}%`,
                  width: `${(lane.duration / total) * 100}%`,
                  background: colorOf(lane.agent),
                  animationDelay: `${index * 90}ms`,
                }}
                title={`${lane.label}: ${lane.duration} ms`}
              />
            </span>
          </li>
        ))}
      </ul>
      <figcaption className="mt-1.5 flex justify-between font-mono text-[10.5px] text-[#7fa39c]">
        <span>0</span>
        <span>{(total / 1000).toFixed(1)} s · illustrative</span>
      </figcaption>
    </figure>
  )
}
