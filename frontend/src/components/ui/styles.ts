// Shared class strings and a tiny class joiner. Kept apart from the component files so
// those export only components (oxlint `only-export-components`).

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ')
}

/** Text inputs, selects and textareas. */
export const CONTROL =
  'block w-full rounded-lg border bg-surface px-3 py-2 text-sm text-ink shadow-card transition-colors placeholder:text-ink-3 hover:border-line-strong focus:border-brand focus:outline-none focus:ring-3 focus:ring-brand/15 disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-ink-3'
export const CONTROL_OK = 'border-line'
export const CONTROL_BAD = 'border-bad ring-3 ring-bad/15 hover:border-bad'

export const LINK = 'font-medium text-brand-ink underline-offset-2 hover:underline dark:text-brand'

/** Table pieces: a header cell and a body cell. */
export const TH = 'px-4 py-2.5 text-start text-xs font-medium text-ink-3 whitespace-nowrap'
export const TD = 'px-4 py-3 align-middle'
