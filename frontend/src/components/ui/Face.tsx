import type { Mood } from '../../lib/mood'
import { cx } from './styles'

const FILL: Record<Mood, string> = { happy: 'var(--mood-happy)', calm: 'var(--mood-calm)', upset: 'var(--mood-upset)' }
const MOUTH: Record<Mood, string> = { happy: 'M23 43Q36 58 49 43', calm: 'M25 47H47', upset: 'M24 52Q36 39 48 52' }

/** How a customer sounded, as a face. Always shown with its word, so it is decoration. */
export function Face({ mood, className }: { mood: Mood; className?: string }) {
  return (
    <svg viewBox="0 0 72 72" aria-hidden className={cx('block size-11 shrink-0', className)}>
      <circle cx="36" cy="36" r="30" fill={FILL[mood]} />
      {mood === 'upset' && <path d="M20 22L30 26M52 22L42 26" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />}
      <circle cx="26" cy="32" r="3.6" fill="#fff" />
      <circle cx="46" cy="32" r="3.6" fill="#fff" />
      <path d={MOUTH[mood]} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}
