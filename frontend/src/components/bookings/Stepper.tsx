import { Minus, Plus } from 'lucide-react'

import { t } from '../../i18n'
import { IconButton } from '../ui'

/** A small number, one press at a time: people or nights. */
export function Stepper({ label, value, min, max, words, onChange }: { label: string; value: number; min: number; max: number; words: string; onChange: (value: number) => void }) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-1.5 text-sm font-semibold">{label}</p>
      <div className="flex items-center gap-3">
        <IconButton label={`${label}: ${t('bookings.fewer')}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
          <Minus aria-hidden className="size-4" />
        </IconButton>
        <output aria-live="polite" className="min-w-24 text-center font-display text-lg font-bold">
          {words}
        </output>
        <IconButton label={`${label}: ${t('bookings.more')}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
          <Plus aria-hidden className="size-4" />
        </IconButton>
      </div>
    </div>
  )
}
