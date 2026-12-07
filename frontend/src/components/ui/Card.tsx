import type { ReactNode } from 'react'

import { cx } from './styles'

type CardProps = {
  title?: ReactNode
  description?: ReactNode
  actions?: ReactNode
  /** No inner padding, for tables and lists that run edge to edge. */
  flush?: boolean
  className?: string
  children: ReactNode
}

export function Card({ title, description, actions, flush = false, className, children }: CardProps) {
  const hasHeader = title || actions || description
  return (
    <section className={cx('rounded-xl border border-line bg-surface shadow-card', className)}>
      {hasHeader && (
        <div className={cx('flex flex-wrap items-start justify-between gap-3', flush ? 'border-b border-line px-5 py-4' : 'px-5 pt-4')}>
          <div className="min-w-0">
            {title && <h2 className="text-[15px] font-semibold text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-[13px] text-ink-3">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={flush ? '' : cx('px-5 pb-5', hasHeader ? 'pt-3' : 'pt-5')}>{children}</div>
    </section>
  )
}

/** The title row of a page or tab, with its main actions on the right. */
export function PageHeader({
  title,
  description,
  actions,
  level = 2,
}: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  level?: 1 | 2
}) {
  const Heading = level === 1 ? 'h1' : 'h2'
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <Heading className={cx('font-semibold tracking-[-0.01em] text-ink', level === 1 ? 'text-2xl' : 'text-lg')}>{title}</Heading>
        {description && <p className="mt-1 max-w-2xl text-sm text-ink-2">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

/** A label and value in a definition list. */
export function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="text-[13px] text-ink-3">{label}</dt>
      <dd className="min-w-0 text-right text-[13px] font-medium break-words text-ink">{children}</dd>
    </div>
  )
}
