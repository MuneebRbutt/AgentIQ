// The controls of the setup pages. Most are bound to one value of the profile by its path
// and show what the server says about it under the field (FR-08-05, UC-08 exception).
import { Minus, Plus } from 'lucide-react'
import { useId } from 'react'
import type { ReactNode, Ref } from 'react'

import { Field, IconButton, cx } from '../../../components/ui'
import { t } from '../../../i18n'
import { getIn, type Path } from '../../../lib/paths'
import { useForm } from './form-context'

type Common = { path: Path; label: string; hint?: ReactNode; className?: string; aside?: ReactNode; hideLabel?: boolean }

function useValue(path: Path) {
  const form = useForm()
  return { value: getIn(form.draft, path), errors: form.errorsAt(path), set: (value: unknown) => form.set(path, value) }
}

export function TextField({
  path,
  optional = false,
  rows,
  type = 'text',
  maxLength,
  placeholder,
  onFocus,
  inputRef,
  ...field
}: Common & {
  /** May stay empty; it is then left out of the profile. */
  optional?: boolean
  /** More than one line. */
  rows?: number
  type?: 'text' | 'email' | 'tel' | 'url'
  maxLength?: number
  placeholder?: string
  onFocus?: () => void
  inputRef?: Ref<HTMLInputElement & HTMLTextAreaElement>
}) {
  const { value, errors, set } = useValue(path)
  const shared = {
    ref: inputRef,
    value: typeof value === 'string' ? value : '',
    maxLength,
    placeholder,
    onFocus,
    onChange: (event: { target: { value: string } }) => set(optional && event.target.value === '' ? null : event.target.value),
  }
  return (
    <Field {...field} errors={errors} aside={field.aside ?? (optional && t('common.optional'))}>
      {(props) => (rows ? <textarea {...props} {...shared} rows={rows} className={cx(props.className, 'leading-relaxed')} /> : <input {...props} {...shared} type={type} />)}
    </Field>
  )
}

export function NumberField({ path, optional = false, min, max, step, ...field }: Common & { optional?: boolean; min?: number; max?: number; step?: number }) {
  const { value, errors, set } = useValue(path)
  return (
    <Field {...field} errors={errors} aside={field.aside ?? (optional && t('common.optional'))}>
      {(props) => (
        <input
          {...props}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          // Prices arrive as text ("1500.00"); show them like any other number.
          value={value === null || value === undefined || value === '' ? '' : String(Number(value))}
          onChange={(event) => set(event.target.value === '' ? (optional ? null : undefined) : Number(event.target.value))}
        />
      )}
    </Field>
  )
}

export function TimeField({ path, ...field }: Common) {
  const { value, errors, set } = useValue(path)
  return (
    <Field {...field} errors={errors}>
      {(props) => <input {...props} type="time" value={typeof value === 'string' ? value.slice(0, 5) : ''} onChange={(event) => set(event.target.value || undefined)} />}
    </Field>
  )
}

export function SelectField({ path, options, onFocus, ...field }: Common & { options: { value: string; label: string }[]; onFocus?: () => void }) {
  const { value, errors, set } = useValue(path)
  return (
    <Field {...field} errors={errors}>
      {(props) => (
        <select {...props} className={cx(props.className, 'pe-8')} value={typeof value === 'string' ? value : ''} onFocus={onFocus} onChange={(event) => set(event.target.value)}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  )
}

/** A value on a line, with what it means in words. */
export function Slider({
  label,
  shown,
  value,
  min,
  max,
  step = 1,
  ends,
  onChange,
}: {
  label: string
  shown: string
  value: number
  min: number
  max: number
  step?: number
  ends?: [start: string, end: string]
  onChange: (value: number) => void
}) {
  return (
    <label className="block text-sm font-semibold">
      <span className="flex justify-between gap-3">
        <span>{label}</span>
        <span aria-hidden className="text-end text-link">
          {shown}
        </span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} aria-valuetext={shown} onChange={(event) => onChange(Number(event.target.value))} className="block h-11 w-full cursor-pointer accent-link" />
      {ends && (
        <span aria-hidden className="-mt-1.5 flex justify-between text-[13px] font-normal text-ink-3">
          <span>{ends[0]}</span>
          <span>{ends[1]}</span>
        </span>
      )}
    </label>
  )
}

/** A slider over chosen values, because nobody needs 37 hours. A value saved elsewhere that
 *  is not among them is added, so opening a page never changes it. */
export function StopSlider({ stops, value, words, ...rest }: { label: string; stops: number[]; value: number; words: (value: number) => string; onChange: (value: number) => void }) {
  const all = [...new Set([...stops, value])].sort((a, b) => a - b)
  return <Slider label={rest.label} shown={words(value)} value={all.indexOf(value)} min={0} max={all.length - 1} onChange={(index) => rest.onChange(all[index])} />
}

/** A count: one press at a time, or typed. */
export function Count({ path, label, hint, min, max }: { path: Path; label: string; hint?: string; min: number; max: number }) {
  const id = useId()
  const { value, errors, set } = useValue(path)
  const number = typeof value === 'number' ? value : min
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-40">
          <label htmlFor={id} className="text-sm font-semibold">
            {label}
          </label>
          {hint && (
            <p id={`${id}-hint`} className="text-[13px] text-ink-3">
              {hint}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <IconButton label={`${label}: ${t('bookings.fewer')}`} disabled={number <= min} onClick={() => set(number - 1)}>
            <Minus aria-hidden className="size-4" />
          </IconButton>
          <input
            id={id}
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            value={typeof value === 'number' ? value : ''}
            aria-describedby={hint ? `${id}-hint` : undefined}
            aria-invalid={errors.length > 0 || undefined}
            onChange={(event) => set(event.target.value === '' ? undefined : Number(event.target.value))}
            className="h-11 w-16 [appearance:textfield] rounded-xl border border-transparent bg-transparent text-center font-display text-[22px] font-bold hover:border-line-strong focus:border-link aria-invalid:border-bad-fill [&::-webkit-inner-spin-button]:appearance-none"
          />
          <IconButton label={`${label}: ${t('bookings.more')}`} disabled={number >= max} onClick={() => set(number + 1)}>
            <Plus aria-hidden className="size-4" />
          </IconButton>
        </div>
      </div>
      {errors.length > 0 && <p className="mt-1 text-[13px] font-semibold text-bad">{errors.join(' ')}</p>}
    </div>
  )
}
