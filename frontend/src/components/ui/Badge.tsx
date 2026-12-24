import type { ReactNode } from 'react'

import { labelFor, toneFor, type Tone } from '../../lib/status'
import { cx } from './styles'

const TONES: Record<Tone, string> = {
  neutral: 'bg-surface-3 text-ink-2',
  good: 'bg-good-soft text-good',
  warn: 'bg-warn-soft text-warn',
  bad: 'bg-bad-soft text-bad',
  brand: 'bg-brand-soft text-brand-ink',
}

/** A short coloured label. The words always say the state too, never the colour alone. */
export function Badge({ tone = 'neutral', className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <span className={cx('inline-flex items-center rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold whitespace-nowrap', TONES[tone], className)}>
      {children}
    </span>
  )
}

/** A status word from the API ("handed_off", "pending"...). */
export function StatusPill({ status, label }: { status: string; label?: string }) {
  return <Badge tone={toneFor(status)}>{label ?? labelFor(status)}</Badge>
}
