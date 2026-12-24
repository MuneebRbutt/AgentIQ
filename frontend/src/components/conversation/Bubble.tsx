import type { ReactNode } from 'react'

import { cx } from '../ui'

/** One message. The assistant's sit at the end of the line, in blue. */
export function Bubble({ who, ours = false, children, foot }: { who: string; ours?: boolean; children: ReactNode; foot?: ReactNode }) {
  return (
    <div className={cx('flex flex-col gap-1', ours ? 'items-end' : 'items-start')}>
      <span className="text-xs text-ink-3">{who}</span>
      <p className={cx('max-w-[85%] rounded-2xl px-4 py-2.5 whitespace-pre-line break-words', ours ? 'bg-brand text-on-brand' : 'bg-surface-3')}>{children}</p>
      {foot}
    </div>
  )
}
