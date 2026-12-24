import { CircleAlert } from 'lucide-react'
import { useId } from 'react'
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'

import { CONTROL, CONTROL_BAD, CONTROL_OK, cx } from './styles'

type ControlProps = { id: string; className: string; 'aria-invalid'?: true; 'aria-describedby'?: string }

type FieldProps = {
  label: ReactNode
  hint?: ReactNode
  errors?: string[]
  className?: string
  /** Shown after the label, e.g. "Optional". */
  aside?: ReactNode
  /** Keeps the label for screen readers only, where the page already says it. */
  hideLabel?: boolean
  children: (props: ControlProps) => ReactNode
}

/** A labelled control that shows the API's messages for it, highlighted (UC-08 exception). */
export function Field({ label, hint, errors = [], className, aside, hideLabel = false, children }: FieldProps) {
  const id = useId()
  const invalid = errors.length > 0
  const describedBy = [hint && `${id}-hint`, invalid && `${id}-error`].filter(Boolean).join(' ')
  return (
    <div className={cx('min-w-0', className)}>
      <div className={hideLabel ? 'sr-only' : 'mb-1.5 flex items-baseline justify-between gap-2'}>
        <label htmlFor={id} className="text-sm font-semibold">
          {label}
        </label>
        {aside && <span className="text-[13px] text-ink-3">{aside}</span>}
      </div>
      {children({
        id,
        className: cx(CONTROL, invalid ? CONTROL_BAD : CONTROL_OK),
        ...(invalid ? { 'aria-invalid': true as const } : {}),
        ...(describedBy ? { 'aria-describedby': describedBy } : {}),
      })}
      {invalid && (
        <p id={`${id}-error`} className="mt-1.5 flex items-start gap-1.5 text-[13px] font-semibold text-bad">
          <CircleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          <span>{errors.join(' ')}</span>
        </p>
      )}
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-[13px] text-ink-3">
          {hint}
        </p>
      )}
    </div>
  )
}

/** Bare controls, for places without a visible label (search boxes, inline edits). */
export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(CONTROL, CONTROL_OK, className)} {...props} />
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cx(CONTROL, CONTROL_OK, 'pe-8', className)} {...props} />
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(CONTROL, CONTROL_OK, className)} {...props} />
}

/** On or off, with the words for each state beside it so the colour isn't the only sign. */
export function Switch({ on, onChange, label, words }: { on: boolean; onChange: (on: boolean) => void; label: string; words?: [on: string, off: string] }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className="inline-flex min-h-11 items-center gap-2.5 text-sm font-semibold">
      <span aria-hidden className={cx('relative h-7 w-12 shrink-0 rounded-full transition-colors', on ? 'bg-brand' : 'bg-line-strong')}>
        <span className={cx('absolute inset-s-0.5 top-0.5 size-6 rounded-full bg-white shadow-sm transition-transform', on && 'translate-x-5 rtl:-translate-x-5')} />
      </span>
      {words && <span aria-hidden>{on ? words[0] : words[1]}</span>}
    </button>
  )
}
