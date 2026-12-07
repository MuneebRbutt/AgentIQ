import { createContext, useContext } from 'react'

export type ToastTone = 'good' | 'bad' | 'info'
export type ToastInput = { tone?: ToastTone; title: string; description?: string }

export type Toaster = {
  show: (toast: ToastInput) => void
  success: (title: string, description?: string) => void
  error: (title: string, description?: string) => void
}

export const ToastContext = createContext<Toaster | null>(null)

const SILENT: Toaster = { show: () => undefined, success: () => undefined, error: () => undefined }

/** Short confirmations and failures that don't need a place on the page. Outside a
 *  <ToastProvider> (some tests) the calls do nothing. */
export function useToast(): Toaster {
  return useContext(ToastContext) ?? SILENT
}
