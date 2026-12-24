// Small hand-built charts for the overview (ADR-0013: no chart library). Every chart names
// its values in text beside the marks, so nothing is read from colour alone, and marks
// grow in once when they first appear.
import { motion } from 'motion/react'
import { useState } from 'react'

import { formatMs, formatNumber } from '../../lib/format'
import { cx } from '../ui'
import { total, type Datum } from './palette'

function percent(value: number, sum: number) {
  return sum ? (value / sum) * 100 : 0
}

/** Horizontal bars, one per row, labelled and valued directly. */
export function BarList({ data, unit, empty = 'Nothing yet.' }: { data: Datum[]; unit?: string; empty?: string }) {
  const max = Math.max(0, ...data.map((item) => item.value))
  if (data.length === 0 || max === 0) return <p className="py-6 text-center text-[13px] text-ink-3">{empty}</p>
  return (
    <ul className="space-y-2.5">
      {data.map((item) => (
        <li key={item.key} className="group grid grid-cols-[minmax(6rem,9rem)_1fr_auto] items-center gap-3" title={`${item.label}: ${item.value}${unit ? ` ${unit}` : ''}`}>
          <span className="truncate text-[13px] text-ink-2">{item.label}</span>
          <span className="relative h-2 overflow-hidden rounded-full bg-surface-2">
            <span
              className="absolute inset-y-0 inset-s-0 origin-left animate-grow-x rounded-full transition-[filter] rtl:origin-right group-hover:brightness-110"
              style={{ width: `${Math.max(percent(item.value, max), 2)}%`, background: item.color ?? 'var(--brand)' }}
            />
          </span>
          <span className="min-w-8 text-end text-[13px] font-medium text-ink tabular-nums">{formatNumber(item.value)}</span>
        </li>
      ))}
    </ul>
  )
}

/** One bar split into parts of a whole, with a legend that highlights its segment. */
export function StackedBar({ data, label, empty = 'Nothing yet.' }: { data: Datum[]; label: string; empty?: string }) {
  const [active, setActive] = useState<string | null>(null)
  const sum = total(data)
  const shown = data.filter((item) => item.value > 0)
  if (sum === 0) return <p className="py-6 text-center text-[13px] text-ink-3">{empty}</p>
  return (
    <div>
      <div role="img" aria-label={`${label}: ${shown.map((item) => `${item.label} ${item.value}`).join(', ')}`} className="flex h-3 gap-0.5 overflow-hidden rounded-full">
        {shown.map((item) => (
          <span
            key={item.key}
            onPointerEnter={() => setActive(item.key)}
            onPointerLeave={() => setActive(null)}
            title={`${item.label}: ${item.value}`}
            className={cx('h-full origin-left animate-grow-x rtl:origin-right transition-opacity first:rounded-s-full last:rounded-e-full', active && active !== item.key && 'opacity-35')}
            style={{ width: `${percent(item.value, sum)}%`, background: item.color }}
          />
        ))}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
        {data.map((item) => (
          <li
            key={item.key}
            onPointerEnter={() => setActive(item.key)}
            onPointerLeave={() => setActive(null)}
            className={cx('flex items-center gap-2 text-[13px] transition-opacity', active && active !== item.key && 'opacity-50')}
          >
            <span aria-hidden className="size-2.5 shrink-0 rounded-sm" style={{ background: item.color }} />
            <span className="truncate text-ink-2">{item.label}</span>
            <span className="ms-auto font-medium text-ink tabular-nums">{formatNumber(item.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** A ring of parts with the total in the middle. */
export function Donut({ data, label, centerLabel, empty = 'Nothing yet.' }: { data: Datum[]; label: string; centerLabel: string; empty?: string }) {
  const [active, setActive] = useState<string | null>(null)
  const sum = total(data)
  if (sum === 0) return <p className="py-6 text-center text-[13px] text-ink-3">{empty}</p>
  const radius = 42
  const circumference = 2 * Math.PI * radius
  const gap = data.filter((item) => item.value > 0).length > 1 ? 2.5 : 0
  // Where each segment starts along the ring, worked out before rendering.
  const starts = data.reduce<number[]>((acc, _item, index) => [...acc, index === 0 ? 0 : acc[index - 1] + (data[index - 1].value / sum) * circumference], [])
  const focus = data.find((item) => item.key === active)

  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg viewBox="0 0 100 100" className="size-36 shrink-0 -rotate-90" role="img" aria-label={`${label}: ${data.map((item) => `${item.label} ${item.value}`).join(', ')}`}>
        <circle cx="50" cy="50" r={radius} fill="none" stroke="var(--surface-2)" strokeWidth="11" />
        {data.map((item, index) => {
          if (item.value === 0) return null
          const length = (item.value / sum) * circumference
          const dash = `${Math.max(length - gap, 0.5)} ${circumference}`
          const circle = (
            <motion.circle
              key={item.key}
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={item.color}
              strokeWidth={active === item.key ? 13 : 11}
              strokeDasharray={dash}
              initial={{ opacity: 0.35, strokeDashoffset: -starts[index] + circumference * 0.14 }}
              animate={{ opacity: 1, strokeDashoffset: -starts[index] }}
              transition={{ duration: 0.62, delay: index * 0.08, ease: [0.16, 1, 0.3, 1] }}
              strokeLinecap="butt"
              className={cx('transition-[stroke-width,opacity] duration-150', active && active !== item.key && 'opacity-35')}
              onPointerEnter={() => setActive(item.key)}
              onPointerLeave={() => setActive(null)}
            >
              <title>{`${item.label}: ${item.value}`}</title>
            </motion.circle>
          )
          return circle
        })}
        <g className="rotate-90" style={{ transformOrigin: '50px 50px' }}>
          <text x="50" y="49" textAnchor="middle" className="fill-ink text-[17px] font-semibold tabular-nums">
            {formatNumber(focus ? focus.value : sum)}
          </text>
          <text x="50" y="62" textAnchor="middle" className="fill-ink-3 text-[7.5px]">
            {focus ? focus.label.toLowerCase() : centerLabel}
          </text>
        </g>
      </svg>
      <ul className="min-w-36 flex-1 space-y-2">
        {data.map((item) => (
          <li
            key={item.key}
            onPointerEnter={() => setActive(item.key)}
            onPointerLeave={() => setActive(null)}
            className={cx('flex items-center gap-2 text-[13px] transition-opacity', active && active !== item.key && 'opacity-50')}
          >
            <span aria-hidden className="size-2.5 rounded-sm" style={{ background: item.color }} />
            <span className="text-ink-2">{item.label}</span>
            <span className="ms-auto font-medium text-ink tabular-nums">{formatNumber(item.value)}</span>
            <span className="w-10 text-end text-xs text-ink-3 tabular-nums">{Math.round(percent(item.value, sum))}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Reply times on one scale: average, median and the 95th percentile as markers. */
export function LatencyRuler({ average, median, p95 }: { average: number | null; median: number | null; p95: number | null }) {
  const values = [average, median, p95].filter((value): value is number => value !== null)
  if (values.length === 0) return <p className="py-6 text-center text-[13px] text-ink-3">No replies in this period.</p>
  const max = niceMax(Math.max(...values) * 1.15)
  const marks = [
    { key: 'p50', label: 'Median', value: median, tone: 'var(--brand)' },
    { key: 'avg', label: 'Average', value: average, tone: 'var(--ink-3)' },
    { key: 'p95', label: '95% within', value: p95, tone: 'var(--warn)' },
  ]
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((step) => step * max)
  return (
    <div>
      <div className="relative mt-8 mb-2 h-2 rounded-full bg-surface-2">
        {median !== null && (
          <span className="absolute inset-y-0 inset-s-0 origin-left animate-grow-x rounded-full bg-brand/25 rtl:origin-right" style={{ width: `${(median / max) * 100}%` }} />
        )}
        {marks.map((mark) =>
          mark.value === null ? null : (
            <span key={mark.key} className="absolute -top-7 flex -translate-x-1/2 flex-col items-center rtl:translate-x-1/2" style={{ insetInlineStart: `${(mark.value / max) * 100}%` }}>
              <span className="rounded bg-surface px-1 text-2xs font-semibold whitespace-nowrap text-ink tabular-nums">{formatMs(mark.value)}</span>
              <span className="mt-0.5 h-5 w-0.5 rounded-full" style={{ background: mark.tone }} />
            </span>
          ),
        )}
      </div>
      <div className="flex justify-between text-2xs text-ink-3 tabular-nums">
        {ticks.map((tick) => (
          <span key={tick}>{formatMs(tick)}</span>
        ))}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5">
        {marks.map((mark) => (
          <li key={mark.key} className="flex items-center gap-2 text-[13px]">
            <span aria-hidden className="h-3 w-0.5 rounded-full" style={{ background: mark.tone }} />
            <span className="text-ink-2">{mark.label}</span>
            <span className="font-medium text-ink tabular-nums">{formatMs(mark.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function niceMax(value: number): number {
  if (value <= 0) return 1000
  const magnitude = 10 ** Math.floor(Math.log10(value))
  const step = [1, 2, 2.5, 5, 10].find((candidate) => candidate * magnitude >= value) ?? 10
  return step * magnitude
}
