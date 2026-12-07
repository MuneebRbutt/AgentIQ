import { cx } from '../ui'

/** The AgentIQ mark: one call routed to several agents, on the brand colour. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cx('size-8 shrink-0', className)}>
      <rect width="32" height="32" rx="9" fill="var(--brand)" />
      <g fill="none" stroke="var(--on-brand)" strokeWidth="2" strokeLinecap="round">
        <path d="M8 16h5c3 0 3-6 6-6h3" opacity="0.65" />
        <path d="M13 16h9" />
        <path d="M13 16c3 0 3 6 6 6h3" opacity="0.65" />
      </g>
      <circle cx="8" cy="16" r="2.6" fill="var(--on-brand)" />
      <circle cx="23.5" cy="10" r="1.9" fill="var(--on-brand)" opacity="0.65" />
      <circle cx="23.5" cy="16" r="1.9" fill="var(--on-brand)" />
      <circle cx="23.5" cy="22" r="1.9" fill="var(--on-brand)" opacity="0.65" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      <span className="text-[15px] font-semibold tracking-[-0.01em] text-ink">AgentIQ</span>
    </span>
  )
}
