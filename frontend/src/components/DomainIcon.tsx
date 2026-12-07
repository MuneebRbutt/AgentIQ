import { BedDouble, Building2, Stethoscope, UtensilsCrossed } from 'lucide-react'

import { cx } from './ui'

const ICONS = { hotel: BedDouble, restaurant: UtensilsCrossed, clinic: Stethoscope } as const

// Each business type gets its own quiet tint, used only on this tile.
const TINTS: Record<string, string> = {
  hotel: 'bg-[color-mix(in_oklab,var(--series-1)_14%,transparent)] text-[var(--series-1)]',
  restaurant: 'bg-[color-mix(in_oklab,var(--series-2)_14%,transparent)] text-[var(--series-2)]',
  clinic: 'bg-[color-mix(in_oklab,var(--series-3)_16%,transparent)] text-[var(--series-3)]',
}

/** The business type as an icon tile. */
export function DomainIcon({ domain, size = 'md', className }: { domain: string; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const Icon = ICONS[domain as keyof typeof ICONS] ?? Building2
  return (
    <span
      aria-hidden
      className={cx(
        'grid shrink-0 place-items-center',
        size === 'sm' ? 'size-6 rounded-md [&>svg]:size-3.5' : size === 'md' ? 'size-9 rounded-lg [&>svg]:size-[18px]' : 'size-12 rounded-xl [&>svg]:size-6',
        TINTS[domain] ?? 'bg-surface-2 text-ink-2',
        className,
      )}
    >
      <Icon />
    </span>
  )
}
