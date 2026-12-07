import type { ReactNode } from 'react'

import { labelFor, toneFor, type Tone } from '../../lib/status'
import { cx } from './styles'

const TONES: Record<Tone, string> = {
  neutral: 'bg-surface-2 text-ink-2 ring-line',
  good: 'bg-good-soft text-good ring-good/20',
  warn: 'bg-warn-soft text-warn ring-warn/20',
  bad: 'bg-bad-soft text-bad ring-bad/20',
  info: 'bg-info-soft text-info ring-info/20',
  brand: 'bg-brand-soft text-brand-ink ring-brand/20 dark:text-brand',
}

const DOTS: Record<Tone, string> = {
  neutral: 'bg-ink-3',
  good: 'bg-good',
  warn: 'bg-warn',
  bad: 'bg-bad',
  info: 'bg-info',
  brand: 'bg-brand',
}

export function Badge({ tone = 'neutral', icon, className, children }: { tone?: Tone; icon?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <span
      className={cx(
        'inline-flex h-5.5 items-center gap-1 rounded-full px-2 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
        TONES[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  )
}

/** A status word from the API ("handed_off", "pending"...) as a coloured pill with a dot,
 *  so the state is readable without relying on colour alone. */
export function StatusPill({ status, label }: { status: string; label?: string }) {
  const tone = toneFor(status)
  return (
    <Badge tone={tone}>
      <span aria-hidden className={cx('size-1.5 rounded-full', DOTS[tone])} />
      {label ?? labelFor(status)}
    </Badge>
  )
}
