import type { SessionDetail, Turn } from '../api/operations'
import { moodOf, moodWord, type Mood } from './mood'
import { t } from '../i18n'

/** One message of the customer and the reply it got. */
export type Exchange = {
  seq: number
  said: string
  at: string
  mood: Mood | null
  confidence: number
  unsure: boolean
  reply: Turn | null
}

export function exchangesOf(session: Pick<SessionDetail, 'turns' | 'sentiment'>): Exchange[] {
  const sounded = new Map(session.sentiment.map((record) => [record.turn_seq, record]))
  return session.turns.flatMap((turn, index) => {
    if (turn.role !== 'customer') return []
    const next = session.turns[index + 1]
    const record = sounded.get(turn.seq)
    return [
      {
        seq: turn.seq,
        said: turn.text,
        at: turn.created_at,
        mood: record ? moodOf(record.label) : null,
        confidence: record?.confidence ?? 0,
        unsure: record?.low_confidence ?? false,
        reply: next?.role === 'assistant' ? next : null,
      },
    ]
  })
}

/** "Calm at first, then happy, then upset": how the customer's mood went. */
export function moodStory(exchanges: Exchange[]): string {
  const path = exchanges.flatMap((exchange) => exchange.mood ?? []).filter((mood, index, all) => mood !== all[index - 1])
  if (path.length === 0) return ''
  if (path.length === 1) return t('conversations.moodAll', { mood: moodWord(path[0]) })
  const [first, ...rest] = path
  return `${t('conversations.moodFirst', { mood: moodWord(first) })}${rest.map((mood) => t('conversations.moodThen', { mood: moodWord(mood).toLowerCase() })).join('')}.`
}
