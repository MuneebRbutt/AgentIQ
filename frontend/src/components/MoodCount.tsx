import { formatNumber, formatPercent } from '../lib/format'
import { MOOD_FILL, moodWord, type Mood } from '../lib/mood'
import { Face, cx } from './ui'

const ORDER: Mood[] = ['happy', 'calm', 'upset']

/** How many messages sounded happy, calm and upset: a face, its word and its share. */
export function MoodCount({ counts }: { counts: Record<Mood, number> }) {
  const all = ORDER.reduce((sum, mood) => sum + counts[mood], 0)
  return (
    <ul className="space-y-4">
      {ORDER.map((mood) => (
        <li key={mood} className="flex items-center gap-3.5">
          <Face mood={mood} />
          <div className="min-w-0 flex-1">
            <div className="flex justify-between gap-3 text-sm">
              <span className="font-semibold">{moodWord(mood)}</span>
              <span className="text-ink-2">
                <strong className="text-ink">{formatNumber(counts[mood])}</strong> · {formatPercent(counts[mood], all)}
              </span>
            </div>
            <div className="mt-1.5 h-2.5 rounded-full bg-surface-3">
              <div className={cx('h-full origin-left animate-grow-x rounded-full rtl:origin-right', MOOD_FILL[mood])} style={{ width: all ? `${(counts[mood] / all) * 100}%` : 0 }} />
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}
