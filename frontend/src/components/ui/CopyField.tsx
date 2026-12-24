import { Check, Copy } from 'lucide-react'
import { useEffect, useState } from 'react'

import { t } from '../../i18n'
import { useToast } from './toast-context'
import { cx } from './styles'

/** A value to paste somewhere else (a webhook URL), with a copy button. */
export function CopyField({ label, value, className }: { label: string; value: string; className?: string }) {
  const [copied, setCopied] = useState(false)
  const toast = useToast()

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1600)
    return () => clearTimeout(timer)
  }, [copied])

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
    } catch {
      toast.error(t('common.copyFailed'), t('common.copyFailedDetail'))
    }
  }

  return (
    <div className={className}>
      <p className="mb-1.5 text-sm font-semibold">{label}</p>
      <div className="flex items-stretch overflow-hidden rounded-xl border border-line bg-surface-2">
        <code className="min-w-0 flex-1 truncate px-3 py-2 font-mono text-xs leading-5 text-ink-2" title={value}>
          {value}
        </code>
        <button
          type="button"
          onClick={() => void copy()}
          aria-label={t('common.copyLabel', { label })}
          className={cx(
            'flex items-center gap-1.5 border-s border-line px-3 text-xs font-medium transition-colors',
            copied ? 'bg-good-soft text-good' : 'bg-surface text-ink-2 hover:text-ink',
          )}
        >
          {copied ? <Check aria-hidden className="size-3.5" /> : <Copy aria-hidden className="size-3.5" />}
          {copied ? t('common.copied') : t('common.copy')}
        </button>
      </div>
    </div>
  )
}
