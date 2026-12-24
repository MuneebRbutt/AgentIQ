import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

import { usePageTitle } from '../../lib/page-title'
import { LINK, cx } from './styles'

type CardProps = {
  title?: ReactNode
  description?: ReactNode
  /** A link or button at the end of the title row. */
  actions?: ReactNode
  /** No inner padding, for tables and lists that run edge to edge. */
  flush?: boolean
  className?: string
  children?: ReactNode
}

export function Card({ title, description, actions, flush = false, className, children }: CardProps) {
  const hasHeader = title || actions
  return (
    <section className={cx('min-w-0 rounded-2xl border border-line bg-surface', className)}>
      {hasHeader && (
        <div className={cx('flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 pt-4', flush && 'border-b border-line pb-4')}>
          <div className="min-w-0">
            {title && <h2 className="text-base">{title}</h2>}
            {description && <p className="mt-0.5 text-[13.5px] text-ink-2">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {children !== undefined && <div className={flush ? undefined : cx('px-5 pb-5', hasHeader ? 'pt-4' : 'pt-5')}>{children}</div>}
    </section>
  )
}

/** The link at the end of a card's title row or a table's line. `label` says which line. */
export function CardLink({ to, label, children }: { to: string; label?: string; children: ReactNode }) {
  return (
    <Link to={to} aria-label={label} className={cx(LINK, 'text-sm')}>
      {children}
    </Link>
  )
}

/** One line of a list card: what it is, a detail, and a chip or button at the end. */
export function Row({ title, detail, end, to }: { title: ReactNode; detail?: ReactNode; end?: ReactNode; to?: string }) {
  const body = (
    <>
      <span className="min-w-0">
        <span className="block font-semibold">{title}</span>
        {detail && <span className="block text-[13.5px] text-ink-2">{detail}</span>}
      </span>
      {end && <span className="flex shrink-0 items-center gap-3">{end}</span>}
    </>
  )
  const look = 'flex items-center justify-between gap-4 border-b border-line px-5 py-3.5 last:border-b-0'
  return to ? (
    <Link to={to} className={cx(look, 'hover:bg-surface-2')}>
      {body}
    </Link>
  ) : (
    <div className={look}>{body}</div>
  )
}

/** The way back, above the title of a page that was opened from a list. */
export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="-ms-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink-2 hover:text-ink">
      <ChevronLeft aria-hidden className="size-4" />
      {children}
    </Link>
  )
}

/** The title of a page, with its main actions at the end of the line. */
export function PageHeader({ title, description, actions, back }: { title: string; description?: ReactNode; actions?: ReactNode; back?: ReactNode }) {
  usePageTitle(title)
  return (
    <header className="mb-7">
      {back}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[28px] leading-tight tracking-[-0.02em] break-words">{title}</h1>
          {description && <p className="mt-1 text-ink-2">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  )
}

/** One headline number. */
export function Stat({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <div className="min-w-0 rounded-2xl border border-line bg-surface px-4 py-3.5 sm:px-5 sm:py-[18px]">
      <div className="text-sm font-medium text-ink-2">{label}</div>
      <div className="my-1 font-display text-[34px] leading-tight font-bold tracking-[-0.02em] sm:text-[40px]">{value}</div>
      {note && <div className="text-[13px] text-ink-3">{note}</div>}
    </div>
  )
}

/** A label above its value. */
export function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[13px] text-ink-3">{label}</dt>
      <dd className="font-semibold break-words">{children}</dd>
    </div>
  )
}
