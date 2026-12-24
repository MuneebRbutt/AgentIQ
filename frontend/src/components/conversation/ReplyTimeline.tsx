import { BookOpenText, CalendarDays, Ear, MessageSquareText, NotebookPen, Play, Send, Smile, Volume2 } from 'lucide-react'
import type { ReactNode } from 'react'

import { t } from '../../i18n'
import type { Step, StepKind, Trace } from '../../lib/trace'
import { usePlayback } from '../../lib/usePlayback'
import { Button, cx } from '../ui'

const LOOK: Record<StepKind, { fill: string; ring: string; icon: ReactNode }> = {
  hear: { fill: 'bg-agent-core', ring: 'border-agent-core', icon: <Ear /> },
  understand: { fill: 'bg-agent-core', ring: 'border-agent-core', icon: <MessageSquareText /> },
  mood: { fill: 'bg-agent-mood', ring: 'border-agent-mood', icon: <Smile /> },
  booking: { fill: 'bg-agent-booking', ring: 'border-agent-booking', icon: <CalendarDays /> },
  answers: { fill: 'bg-agent-answers', ring: 'border-agent-answers', icon: <BookOpenText /> },
  reply: { fill: 'bg-agent-core', ring: 'border-agent-core', icon: <Send /> },
  speak: { fill: 'bg-agent-core', ring: 'border-agent-core', icon: <Volume2 /> },
  save: { fill: 'bg-agent-core', ring: 'border-agent-core', icon: <NotebookPen /> },
}

const seconds = (ms: number) => `${(ms / 1000).toFixed(2)} s`

/** Round steps for the time axis, at most five of them. */
function ticksFor(total: number): number[] {
  const step = [100, 200, 250, 500, 1000, 2000, 2500, 5000, 10_000].find((size) => total / size <= 5) ?? total
  return Array.from({ length: Math.floor(total / step) + 1 }, (_, index) => index * step)
}

/** How one reply was made: who did what, in which order and for how long. It plays the
 *  real measurements again, slowly, so a person can follow. */
export function ReplyTimeline({ trace, after }: { trace: Trace; after?: ReactNode }) {
  const { steps, total, unused } = trace
  const { now, playing, play } = usePlayback(total)
  if (steps.length === 0) return <p className="p-6 text-ink-2">{t('conversations.noReply')}</p>

  // Leaves room at the end of the line for the last step's time.
  const span = total * 1.14
  const place = (ms: number) => `${(ms / span) * 100}%`

  return (
    <div className="p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex-[1_1_300px]">
          <h2 className="text-[22px]">{t('conversations.made')}</h2>
          <p className="text-ink-2">{story(trace, now)}</p>
        </div>
        <div className="flex items-center gap-[18px]">
          <div className="text-end">
            <div className="font-display text-[34px] leading-none font-bold">{seconds(now)}</div>
            <div className="text-[12.5px] text-ink-3">{playing ? t('conversations.slow') : t('conversations.wait')}</div>
          </div>
          <Button variant="secondary" onClick={play} icon={<Play aria-hidden className="size-3 fill-current" />}>
            {t('conversations.playAgain')}
          </Button>
        </div>
      </div>

      <div aria-hidden className="hidden gap-5 md:grid md:grid-cols-[300px_1fr]">
        <span />
        <div className="relative h-6 font-mono text-xs text-ink-3">
          {ticksFor(total).map((tick) => (
            <span key={tick} className={cx('absolute whitespace-nowrap', tick > 0 && '-translate-x-1/2 rtl:translate-x-1/2')} style={{ insetInlineStart: place(tick) }}>
              {tick === 0 ? '0' : `${tick / 1000} s`}
            </span>
          ))}
        </div>
      </div>
      <ol>
        {steps.map((step) => (
          <StepRow key={step.id} step={step} now={now} playing={playing} place={place} />
        ))}
      </ol>
      {(unused.length > 0 || after) && (
        <div className="space-y-2 border-t border-line pt-3.5 text-sm text-ink-2">
          {unused.length > 0 && <p>{t('conversations.notNeeded', { names: unused.map((kind) => t(`conversations.step.${kind}`)).join(t('conversations.and')) })}</p>}
          {!playing && after}
        </div>
      )}
    </div>
  )
}

function StepRow({ step, now, playing, place }: { step: Step; now: number; playing: boolean; place: (ms: number) => string }) {
  const { fill, ring, icon } = LOOK[step.kind]
  const end = step.start + step.duration
  const done = now >= end
  const working = !done && now >= step.start
  const state = done ? 'conversations.doneState' : working ? 'conversations.workingState' : 'conversations.waitingState'
  return (
    <li className="grid items-center gap-x-5 gap-y-1.5 border-t border-line py-3 md:grid-cols-[300px_1fr]">
      <div className={cx('flex items-center gap-3 transition-opacity', !done && !working && 'opacity-50')}>
        <span aria-hidden className="relative grid size-[46px] shrink-0 place-items-center">
          <span className={cx('grid size-9 place-items-center rounded-full text-white [&>svg]:size-[18px]', fill)}>{icon}</span>
          {working && <span className={cx('absolute inset-0 animate-spin rounded-full border-3 border-t-transparent! border-r-transparent! rtl:border-l-transparent!', ring)} />}
        </span>
        <span className="min-w-0">
          <span className="block font-bold">
            {t(`conversations.step.${step.kind}`)} <span className="text-[12.5px] font-semibold text-ink-3">{t(state)}</span>
          </span>
          <span className="line-clamp-3 text-sm leading-snug text-ink-2">{done ? step.did : t(`conversations.doing.${step.kind}`)}</span>
          <span className="sr-only">{seconds(step.duration)}</span>
        </span>
      </div>
      <div aria-hidden className="relative h-10 rounded-md bg-surface-2">
        <span className="absolute top-[9px] h-[22px] rounded-md border-[1.5px] border-dashed border-line-strong" style={{ insetInlineStart: place(step.start), width: place(step.duration) }} />
        <span className={cx('absolute top-[9px] h-[22px] rounded-md', fill)} style={{ insetInlineStart: place(step.start), width: place(Math.max(0, Math.min(step.duration, now - step.start))) }} />
        {done && (
          <span className="absolute top-[9px] ps-2 font-mono text-[13px] leading-[22px] font-bold whitespace-nowrap" style={{ insetInlineStart: place(end) }}>
            {seconds(step.duration)}
          </span>
        )}
        {playing && <span className="absolute -inset-y-3 w-0.5 bg-link" style={{ insetInlineStart: place(now) }} />}
      </div>
    </li>
  )
}

function story({ steps, total, handedOff }: Trace, now: number): string {
  if (now >= total) {
    if (handedOff) return `${t('conversations.storyDone')} ${t('conversations.storyHandoff')}`
    const kinds = new Set(steps.map((step) => step.kind))
    return kinds.has('booking') && kinds.has('answers') ? `${t('conversations.storyDone')} ${t('conversations.storyParallel')}` : t('conversations.storyDone')
  }
  const agents = steps.filter((step) => step.kind === 'booking' || step.kind === 'answers')
  const reply = steps.find((step) => step.kind === 'reply')
  if (reply && now >= reply.start) return t('conversations.storyLast')
  if (agents.some((step) => now >= step.start)) return t('conversations.storyWork')
  return t('conversations.storyFirst')
}
