// Shared class strings and a tiny class joiner. Kept apart from the component files so
// those export only components (oxlint `only-export-components`).

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ')
}

/** Text inputs, selects and textareas. */
export const CONTROL =
  'block w-full min-h-[46px] rounded-xl border bg-surface px-3.5 py-2.5 text-[15px] text-ink transition-colors placeholder:text-ink-3 hover:border-ink-3 focus:border-link focus:outline-2 focus:outline-offset-0 focus:outline-link/30 disabled:cursor-not-allowed disabled:bg-surface-3 disabled:text-ink-3'
export const CONTROL_OK = 'border-line-strong'
export const CONTROL_BAD = 'border-bad-fill outline-2 outline-bad-fill/20'

export const LINK = 'font-semibold text-link underline-offset-4 hover:underline'

/** Table pieces: a header cell and a body cell. */
export const TH = 'bg-surface-2 px-4 py-3 text-start text-[13px] font-semibold whitespace-nowrap text-ink-3'
export const TD = 'px-4 py-3.5 align-middle'

/** A round choice: dark when chosen (days, services, times). */
export function choice(on: boolean, extra = ''): string {
  return cx(
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-[18px] text-sm font-bold whitespace-nowrap transition-colors disabled:cursor-not-allowed',
    on ? 'border-night bg-night text-white' : 'border-line-strong bg-surface text-ink hover:border-ink-3',
    extra,
  )
}
