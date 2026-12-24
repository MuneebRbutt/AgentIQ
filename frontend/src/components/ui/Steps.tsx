import { cx } from './styles'

type Tone = 'done' | 'good' | 'bad' | 'todo'
const TONES: Record<Tone, string> = { done: 'bg-brand', good: 'bg-mood-happy', bad: 'bg-mood-upset', todo: 'bg-surface-3' }

/** Where something stands on a short, fixed path: waiting, being called, done. */
export function Steps({ steps, current }: { steps: { label: string; tone: Tone }[]; current: number }) {
  return (
    <ol className="flex gap-2">
      {steps.map((step, index) => (
        <li key={index} aria-current={index === current ? 'step' : undefined} className="min-w-0 flex-1">
          <span aria-hidden className={cx('block h-2.5 rounded-full transition-colors duration-500', TONES[step.tone])} />
          <span className={cx('mt-2 block text-sm leading-snug', index === current ? 'font-bold' : 'font-medium text-ink-2')}>{step.label}</span>
        </li>
      ))}
    </ol>
  )
}
