import { Check, Copy } from 'lucide-react'
import { useEffect, useState } from 'react'

import { t } from '../../i18n'
import { Button } from './Button'
import { useToast } from './toast-context'

/** Copies a number, address or link, and says so. `label` names what is copied. */
export function CopyButton({ label, value, variant = 'secondary', size }: { label: string; value: string; variant?: 'primary' | 'secondary'; size?: 'sm' | 'md' }) {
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
    <Button
      variant={variant}
      size={size}
      aria-label={copied ? t('common.copied') : t('common.copyLabel', { label })}
      icon={copied ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
      onClick={() => void copy()}
    >
      {copied ? t('common.copied') : t('common.copy')}
    </Button>
  )
}
