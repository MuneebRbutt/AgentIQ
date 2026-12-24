import { CopyButton } from './CopyButton'

/** A value to paste somewhere else (a webhook address), with a copy button. */
export function CopyField({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={className}>
      <p className="mb-1.5 text-sm font-semibold">{label}</p>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 rounded-xl border border-line bg-surface-2 px-3 py-2.5 font-mono text-[13px] break-all text-ink-2">{value}</code>
        <CopyButton label={label} value={value} size="sm" />
      </div>
    </div>
  )
}
