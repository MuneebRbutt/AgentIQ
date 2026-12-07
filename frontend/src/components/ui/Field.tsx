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
  children: (props: ControlProps) => ReactNode
}

/** A labelled control that shows the API's messages for it, highlighted (UC-08 exception). */
export function Field({ label, hint, errors = [], className, aside, children }: FieldProps) {
  const id = useId()
  const invalid = errors.length > 0
  const describedBy = [hint && `${id}-hint`, invalid && `${id}-error`].filter(Boolean).join(' ')
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-medium text-ink">
          {label}
        </label>
        {aside && <span className="text-xs text-ink-3">{aside}</span>}
      </div>
      {children({
        id,
        className: cx(CONTROL, invalid ? CONTROL_BAD : CONTROL_OK),
        ...(invalid ? { 'aria-invalid': true as const } : {}),
        ...(describedBy ? { 'aria-describedby': describedBy } : {}),
      })}
      {invalid && (
        <p id={`${id}-error`} className="mt-1.5 flex items-start gap-1 text-xs font-medium text-bad">
          <CircleAlert aria-hidden className="mt-px size-3.5 shrink-0" />
          <span>{errors.join(' ')}</span>
        </p>
      )}
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-ink-3">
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
  return <select className={cx(CONTROL, CONTROL_OK, 'pr-8', className)} {...props} />
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(CONTROL, CONTROL_OK, className)} {...props} />
}
