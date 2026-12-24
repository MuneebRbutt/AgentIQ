import { LoaderCircle } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

import type { LiveCall as Call, SessionDetail } from '../../api/operations'
import { t } from '../../i18n'
import type { Config } from '../../lib/catalog'
import { summaryLine } from '../../lib/conversations'
import { exchangesOf } from '../../lib/exchanges'
import { formatElapsed } from '../../lib/format'
import { MOOD_TEXT, moodWord } from '../../lib/mood'
import { useNow } from '../../lib/useNow'
import { EqBars } from '../EqBars'
import { Card, Face, cx } from '../ui'
import { Bubble } from './Bubble'

/** A call while it happens: who is speaking or thinking, every word so far and how the
 *  caller sounds. The owner can only watch (ADR-0016). */
export function LiveCall({ session, call, config }: { session: SessionDetail; call: Call; config: Config }) {
  const thinking = call.activity === 'thinking'
  const mood = exchangesOf(session).findLast((exchange) => exchange.mood)?.mood ?? 'calm'
  // While AgentIQ thinks, the caller's last words are on the call but not yet in the turns.
  const heard = thinking && call.latest_role === 'customer' && call.latest_text !== session.turns.at(-1)?.text ? call.latest_text : null

  const end = useRef<HTMLDivElement>(null)
  const lines = session.turns.length + (heard ? 1 : 0)
  useEffect(() => {
    end.current?.scrollIntoView?.({ block: 'nearest' })
  }, [lines, thinking])

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_290px]">
      <div className="space-y-5">
        <div role="status" className="grid gap-3 sm:grid-cols-2">
          {call.activity === 'transferring' ? (
            <Part on name={t('conversations.transferring')} note={t('conversations.stepCalling')} picture={<LoaderCircle className="size-8 animate-spin" />} />
          ) : (
            <>
              <Part on={!thinking} name={t('conversations.listening')} note={t('conversations.listeningDetail')} picture={thinking ? <Flat /> : <EqBars count={7} />} />
              <Part on={thinking} name={t('conversations.thinking')} note={t('conversations.thinkingDetail')} picture={<LoaderCircle className={cx('size-8', thinking && 'animate-spin')} />} />
            </>
          )}
        </div>
        <Card>
          <div aria-live="polite" className="flex max-h-[60vh] min-h-[300px] flex-col gap-4 overflow-y-auto">
            {lines === 0 && <p className="text-ink-2">{t('conversations.justAnswered')}</p>}
            {session.turns.map((turn) => (
              <Bubble key={turn.seq} who={turn.role === 'customer' ? t('conversations.customer') : 'AgentIQ'} ours={turn.role === 'assistant'}>
                {turn.text}
              </Bubble>
            ))}
            {heard && <Bubble who={t('conversations.customer')}>{heard}</Bubble>}
            {thinking && (
              <span aria-hidden className="flex h-11 items-center gap-1.5 self-end rounded-2xl bg-brand-soft px-4 text-link">
                {[0, 1, 2].map((dot) => (
                  <i key={dot} className="size-2 animate-typing rounded-full bg-current" style={{ animationDelay: `${dot * 0.2}s` }} />
                ))}
              </span>
            )}
            <div ref={end} />
          </div>
        </Card>
      </div>
      <div className="space-y-5">
        <Card title={t('conversations.soundsNow')}>
          <div className="flex items-center gap-4">
            <Face mood={mood} className="size-[72px]" />
            <div>
              <p className={cx('font-display text-[26px] leading-tight font-bold', MOOD_TEXT[mood])}>{moodWord(mood)}</p>
              <p className="text-ink-2">{mood === 'upset' ? t('conversations.mayNeed') : t('conversations.noNeed')}</p>
            </div>
          </div>
        </Card>
        <Card title={t('conversations.soFar')}>
          <p className="font-display text-xl leading-snug font-bold">{summaryLine(session, config.timezone) ?? t('conversations.justAnswered')}</p>
        </Card>
        <div className="rounded-2xl border border-line bg-surface-2 p-5 text-ink-2">
          <strong className="text-ink">{t('conversations.onlyWatching')}</strong>
          <p>{t('conversations.onlyWatchingDetail')}</p>
        </div>
      </div>
    </div>
  )
}

/** The running clock of a live call. */
export function LiveClock({ since }: { since: string }) {
  const now = useNow(1000)
  return (
    <span className="inline-flex items-center gap-2.5 rounded-full bg-night px-[18px] py-2 font-bold text-white">
      <span aria-hidden className="size-2.5 animate-live-dot rounded-full bg-mood-happy" />
      {t('conversations.live')} <span className="font-mono">{formatElapsed(now - new Date(since).getTime())}</span>
    </span>
  )
}

function Part({ on, name, note, picture }: { on: boolean; name: string; note: string; picture: ReactNode }) {
  return (
    <div className={cx('flex min-h-[72px] items-center gap-3.5 rounded-2xl border-2 px-4 py-3 transition-colors', on ? 'border-link bg-brand-soft' : 'border-line bg-surface')}>
      <span aria-hidden className={cx('grid w-11 shrink-0 place-items-center', on ? 'text-link' : 'text-ink-3')}>
        {picture}
      </span>
      <span>
        <strong className={on ? 'text-brand-ink' : 'text-ink-3'}>{name}</strong>
        <span className="block text-[13.5px] text-ink-2">{note}</span>
      </span>
    </div>
  )
}

function Flat() {
  return (
    <span className="flex h-6 items-center gap-[3px]">
      {[0, 1, 2, 3, 4, 5, 6].map((bar) => (
        <i key={bar} className="h-1.5 w-[3px] rounded-full bg-current" />
      ))}
    </span>
  )
}
