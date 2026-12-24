import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'

import { t } from '../../i18n'
import { Button } from './Button'
import { TH, cx } from './styles'

/** A table that scrolls sideways on narrow screens instead of squashing its columns. */
export function Table({ head, children, label }: { head: ReactNode[]; children: ReactNode; label?: string }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
      <table className="w-full min-w-[640px] border-collapse text-sm" aria-label={label}>
        <thead className="border-b border-line">
          <tr>
            {head.map((cell, index) => (
              <th key={index} scope="col" className={TH}>
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  )
}

/** Previous/next paging. The API gives no total count, so "next" is offered when a page
 *  came back full (we ask for one extra row to know). */
export function Pagination({ page, hasNext, onPage, className }: { page: number; hasNext: boolean; onPage: (page: number) => void; className?: string }) {
  if (page === 0 && !hasNext) return null
  return (
    <nav aria-label={t('common.pages')} className={cx('mt-4 flex items-center justify-between gap-3', className)}>
      <Button size="sm" variant="secondary" icon={<ChevronLeft aria-hidden className="size-4" />} disabled={page === 0} onClick={() => onPage(page - 1)}>
        {t('common.newer')}
      </Button>
      <span className="text-[13px] text-ink-3">{t('common.pageNumber', { page: page + 1 })}</span>
      <Button size="sm" variant="secondary" disabled={!hasNext} onClick={() => onPage(page + 1)}>
        {t('common.older')}
        <ChevronRight aria-hidden className="size-4" />
      </Button>
    </nav>
  )
}
