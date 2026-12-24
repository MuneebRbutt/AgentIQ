import { TriangleAlert, CircleCheck, Info, X } from 'lucide-react'
import { useCallback, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { t } from '../../i18n'
import { cx } from './styles'
import { ToastContext, type ToastInput, type ToastTone, type Toaster } from './toast-context'

type Toast = ToastInput & { id: number }

const ICONS: Record<ToastTone, ReactNode> = {
  good: <CircleCheck aria-hidden className="size-4 text-good" />,
  bad: <TriangleAlert aria-hidden className="size-4 text-bad" />,
  info: <Info aria-hidden className="size-4 text-link" />,
}

const LIFETIME_MS = 4500

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const next = useRef(1)

  const dismiss = useCallback((id: number) => setToasts((current) => current.filter((toast) => toast.id !== id)), [])

  const show = useCallback(
    (input: ToastInput) => {
      const id = next.current++
      setToasts((current) => [...current.slice(-3), { tone: 'info', ...input, id }])
      setTimeout(() => dismiss(id), input.tone === 'bad' ? LIFETIME_MS * 1.6 : LIFETIME_MS)
    },
    [dismiss],
  )

  const value = useMemo<Toaster>(
    () => ({
      show,
      success: (title, description) => show({ tone: 'good', title, description }),
      error: (title, description) => show({ tone: 'bad', title, description }),
    }),
    [show],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-e-4 bottom-4 z-[60] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.tone === 'bad' ? 'alert' : 'status'}
            className={cx('pointer-events-auto flex animate-pop-in gap-3 rounded-2xl border border-line bg-surface px-4 py-3 shadow-pop')}
          >
            <span className="mt-0.5">{ICONS[toast.tone ?? 'info']}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">{toast.title}</p>
              {toast.description && <p className="mt-0.5 text-[13px] text-ink-2">{toast.description}</p>}
            </div>
            <button type="button" aria-label={t('common.close')} onClick={() => dismiss(toast.id)} className="-me-1 grid size-6 place-items-center rounded text-ink-3 hover:bg-surface-2 hover:text-ink">
              <X aria-hidden className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
