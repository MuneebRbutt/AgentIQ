import { ArrowRight } from 'lucide-react'
import { Fragment } from 'react'

import { t } from '../../i18n'
import type { Exchange } from '../../lib/exchanges'
import { formatClock } from '../../lib/format'
import { MOOD_SOFT, MOOD_TEXT, moodWord } from '../../lib/mood'
import { resultOf } from '../../lib/trace'
import { Face, cx } from '../ui'

/** The conversation as the customer felt it: one card per message, in order, with what it
 *  led to. Choosing a card shows how its reply was made. */
export function MoodCards({ exchanges, chosen, onChoose, timeZone }: { exchanges: Exchange[]; chosen: number; onChoose: (index: number) => void; timeZone: string }) {
  return (
    <div role="group" aria-label={t('conversations.felt')} className="-m-1 flex items-stretch gap-2 overflow-x-auto p-1 pb-2">
      {exchanges.map((exchange, index) => {
        const on = index === chosen
        const mood = exchange.mood ?? 'calm'
        return (
          <Fragment key={exchange.seq}>
            {index > 0 && <ArrowRight aria-hidden className="size-6 shrink-0 self-center text-ink-3" />}
            <button
              type="button"
              aria-pressed={on}
              onClick={() => onChoose(index)}
              className={cx(
                'flex w-[230px] max-w-[330px] shrink-0 grow flex-col gap-3 rounded-[20px] border-2 p-[18px] text-start transition-colors',
                MOOD_SOFT[mood],
                on ? 'border-ink' : 'border-transparent hover:border-line-strong',
              )}
            >
              <span className="flex items-center gap-3.5">
                <Face mood={mood} className="size-14" />
                <span className="min-w-0">
                  <span className={cx('block font-display text-[26px] leading-tight font-bold', MOOD_TEXT[mood])}>
                    {exchange.mood ? moodWord(exchange.mood) : t('conversations.moodMissing')}
                  </span>
                  <span className="block text-[13px] text-ink-2">
                    {formatClock(exchange.at, timeZone)}
                    {exchange.mood && ` · ${exchange.unsure ? t('conversations.unsure') : t('conversations.sure', { percent: Math.round(exchange.confidence * 100) })}`}
                  </span>
                </span>
              </span>
              <span className="line-clamp-4 flex-1 font-quote text-[21px] leading-tight italic">“{exchange.said}”</span>
              <span className={cx('text-[13.5px] font-bold', MOOD_TEXT[mood])}>{resultOf(exchange.reply?.data)}</span>
            </button>
          </Fragment>
        )
      })}
    </div>
  )
}
