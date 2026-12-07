import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from './Button'
import { TH, cx } from './styles'

/** A table that scrolls sideways on narrow screens instead of squashing its columns. */
export function Table({ head, children, label }: { head: ReactNode[]; children: ReactNode; label?: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm" aria-label={label}>
        <thead className="border-b border-line bg-surface-2/50">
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
export function Pagination({
  page,
  hasNext,
  onPage,
  className,
}: {
  page: number
  hasNext: boolean
  onPage: (page: number) => void
  className?: string
}) {
  if (page === 0 && !hasNext) return null
  return (
    <nav aria-label="Pages" className={cx('flex items-center justify-between gap-3 border-t border-line px-4 py-3', className)}>
      <span className="text-xs text-ink-3">Page {page + 1}</span>
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" icon={<ChevronLeft aria-hidden className="size-4" />} disabled={page === 0} onClick={() => onPage(page - 1)}>
          Previous
        </Button>
        <Button size="sm" variant="secondary" disabled={!hasNext} onClick={() => onPage(page + 1)}>
          Next
          <ChevronRight aria-hidden className="size-4" />
        </Button>
      </div>
    </nav>
  )
}
