import { motion } from 'motion/react'
import { useId, useRef } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'

import { cx } from './styles'

export type SegmentOption<T extends string | number> = { value: T; label: ReactNode; count?: number }

/** A row of mutually exclusive choices (filters, periods), as a radio group with arrow-key
 *  movement. */
export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
  size = 'md',
}: {
  label: string
  value: T
  options: SegmentOption<T>[]
  onChange: (value: T) => void
  size?: 'sm' | 'md'
}) {
  const group = useRef<HTMLDivElement>(null)
  const pillId = useId()

  function onKeyDown(event: KeyboardEvent) {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    event.preventDefault()
    const index = options.findIndex((option) => option.value === value)
    const next = options[(index + step + options.length) % options.length]
    onChange(next.value)
    requestAnimationFrame(() => group.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus())
  }

  return (
    <div
      ref={group}
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
      className="inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-lg border border-line bg-surface-2 p-0.5"
    >
      {options.map((option) => {
        const checked = option.value === value
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={cx(
              'relative inline-flex items-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors',
              size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-8 px-3 text-[13px]',
              checked ? 'text-ink' : 'text-ink-3 hover:text-ink',
            )}
          >
            {checked && (
              <motion.span
                layoutId={pillId}
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                aria-hidden
                className="absolute inset-0 rounded-md bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.08)] ring-1 ring-line"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {option.label}
              {option.count !== undefined && (
                <span className={cx('rounded px-1 text-2xs tabular-nums', checked ? 'bg-brand-soft text-brand-ink dark:text-brand' : 'bg-surface-3 text-ink-3')}>
                  {option.count}
                </span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}
