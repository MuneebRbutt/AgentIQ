import { t } from '../i18n'

/** The sentiment labels of the API, in the words the dashboard uses. */
export type Mood = 'happy' | 'calm' | 'upset'

export function moodOf(label: string | null | undefined): Mood {
  if (label === 'positive') return 'happy'
  return label === 'negative' ? 'upset' : 'calm'
}

export function moodWord(mood: Mood): string {
  return t(`mood.${mood}`)
}

/** Bar and dot colours, as classes. */
export const MOOD_FILL: Record<Mood, string> = { happy: 'bg-mood-happy', calm: 'bg-mood-calm', upset: 'bg-mood-upset' }
export const MOOD_TEXT: Record<Mood, string> = { happy: 'text-good', calm: 'text-ink-2', upset: 'text-bad' }
export const MOOD_SOFT: Record<Mood, string> = { happy: 'bg-good-soft', calm: 'bg-surface-3', upset: 'bg-bad-soft' }
