import { useRef } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'

import { cx } from './styles'

export type SegmentOption<T extends string | number> = { value: T; label: ReactNode; count?: number }

/** One choice out of a few (filters, periods), as a radio group with arrow-key movement. */
export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: SegmentOption<T>[]
  onChange: (value: T) => void
}) {
  const group = useRef<HTMLDivElement>(null)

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
      className="inline-flex max-w-full flex-wrap overflow-hidden rounded-[22px] border border-line-strong bg-surface"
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
              'inline-flex min-h-11 items-center gap-1.5 px-4 text-sm font-semibold whitespace-nowrap -outline-offset-4 transition-colors',
              checked ? 'bg-night text-white' : 'text-ink hover:bg-surface-3',
            )}
          >
            {option.label}
            {option.count !== undefined && <span className="tabular-nums opacity-80">({option.count})</span>}
          </button>
        )
      })}
    </div>
  )
}
