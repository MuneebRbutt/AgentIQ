import { cx } from '../ui'

/** The AgentIQ mark: a voice, on the brand blue. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 26 26" aria-hidden className={cx('size-[26px] shrink-0', className)}>
      <rect width="26" height="26" rx="7" fill="var(--brand)" />
      <path d="M8 10v6M13 7v12M18 10v6" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-2.5 text-lg font-bold tracking-[-0.01em]', className)}>
      <LogoMark />
      AgentIQ
    </span>
  )
}
