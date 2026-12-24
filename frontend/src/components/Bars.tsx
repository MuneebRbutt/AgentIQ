import { formatNumber } from '../lib/format'
import { cx } from './ui'

/** Named amounts next to each other, each bar as long as its share of the largest. */
export function Bars({ items }: { items: { label: string; value: number; fill: string }[] }) {
  const most = Math.max(1, ...items.map((item) => item.value))
  return (
    <ul className="space-y-[18px]">
      {items.map((item) => (
        <li key={item.label}>
          <div className="mb-1.5 flex justify-between gap-3 text-sm">
            <span>{item.label}</span>
            <strong>{formatNumber(item.value)}</strong>
          </div>
          <div className="h-2.5 rounded-full bg-surface-3">
            <div className={cx('h-full origin-left animate-grow-x rounded-full rtl:origin-right', item.fill)} style={{ width: `${(item.value / most) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}
