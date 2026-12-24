import { TriangleAlert, CircleCheck, Info, RotateCw } from 'lucide-react'
import type { ReactNode } from 'react'

import { t } from '../../i18n'
import { errorText } from '../../lib/status'
import { Button } from './Button'
import { cx } from './styles'

type NoticeTone = 'bad' | 'info' | 'good' | 'warn'

const NOTICE: Record<NoticeTone, { box: string; icon: ReactNode }> = {
  bad: { box: 'border-bad/25 bg-bad-soft text-ink', icon: <TriangleAlert aria-hidden className="size-4 text-bad" /> },
  warn: { box: 'border-warn/25 bg-warn-soft text-ink', icon: <TriangleAlert aria-hidden className="size-4 text-warn" /> },
  info: { box: 'border-info/25 bg-info-soft text-ink', icon: <Info aria-hidden className="size-4 text-info" /> },
  good: { box: 'border-good/25 bg-good-soft text-ink', icon: <CircleCheck aria-hidden className="size-4 text-good" /> },
}

/** An inline message. Problems are announced as alerts; the rest politely. */
export function Notice({
  tone = 'bad',
  title,
  action,
  className,
  children,
}: {
  tone?: NoticeTone
  title?: ReactNode
  action?: ReactNode
  className?: string
  children?: ReactNode
}) {
  const { box, icon } = NOTICE[tone]
  return (
    <div role={tone === 'bad' ? 'alert' : 'status'} className={cx('flex gap-2.5 rounded-lg border px-3.5 py-2.5 text-[13px]', box, className)}>
      <span className="mt-px shrink-0">{icon}</span>
      <div className="min-w-0 flex-1">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className={title ? 'mt-0.5 text-ink-2' : ''}>{children}</div>}
      </div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </div>
  )
}

/** A failed load, with what went wrong and a way to try again. */
export function ErrorState({ error, onRetry, className }: { error: unknown; onRetry?: () => void; className?: string }) {
  return (
    <Notice
      className={className}
      title={t('common.loadFailed')}
      action={
        onRetry && (
          <Button size="sm" variant="secondary" icon={<RotateCw aria-hidden className="size-3.5" />} onClick={onRetry}>
            {t('common.tryAgain')}
          </Button>
        )
      }
    >
      {errorText(error)}
    </Notice>
  )
}

/** Nothing to show yet: say what will appear here and how to get it. */
export function EmptyState({
  icon,
  title,
  children,
  action,
  compact = false,
}: {
  icon?: ReactNode
  title: ReactNode
  children?: ReactNode
  action?: ReactNode
  compact?: boolean
}) {
  return (
    <div className={cx('flex flex-col items-center text-center', compact ? 'px-4 py-8' : 'px-6 py-14')}>
      {icon && (
        <div className="mb-3 grid size-11 place-items-center rounded-xl border border-line bg-surface-2 text-ink-3 [&>svg]:size-5">
          {icon}
        </div>
      )}
      <p className="text-sm font-medium text-ink">{title}</p>
      {children && <div className="mt-1 max-w-sm text-[13px] text-ink-3">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cx('block animate-shimmer rounded-md bg-surface-3', className)} />
}

/** Placeholder rows while a list or table loads. */
export function Loading({ label = t('common.loading'), rows = 3, className }: { label?: string; rows?: number; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={cx('space-y-3 py-2', className)}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-3">
          <Skeleton className="size-8 shrink-0 rounded-lg" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3 w-2/5" />
            <Skeleton className="h-3 w-3/4" />
          </div>
        </div>
      ))}
    </div>
  )
}
