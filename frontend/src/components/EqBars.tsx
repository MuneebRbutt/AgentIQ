import { cx } from './ui'

/** The moving bars of a voice. Shown only while somebody is really on the phone. */
export function EqBars({ count = 22, className }: { count?: number; className?: string }) {
  return (
    <span aria-hidden className={cx('flex h-7 items-center gap-[3px]', className)}>
      {Array.from({ length: count }, (_, index) => (
        <i key={index} className="h-full w-[3px] animate-eq-bar rounded-full bg-current" style={{ animationDelay: `-${(index * 0.27) % 1}s` }} />
      ))}
    </span>
  )
}
