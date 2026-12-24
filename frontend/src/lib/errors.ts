// Turns the API's validation errors into messages an operator can act on (NFR02-02).
import type { FieldError } from '../api/client'
import { t } from '../i18n'
import { weekdayName, type Weekday } from './days'
import { pathKey, type Path } from './paths'

// FastAPI prefixes request-body errors with where the value came from.
const WRAPPERS = new Set(['body', 'config'])

export function errorPath(error: FieldError): Path {
  const loc = [...error.loc]
  while (loc.length > 0 && WRAPPERS.has(String(loc[0]))) loc.shift()
  return loc
}

// The rules the profile checks by itself (backend/app/profiles/schema.py), in the words of
// this screen's language.
const RULES: [RegExp, (match: RegExpMatchArray) => string][] = [
  [/open at least one day/, () => t('errors.neverOpen')],
  [/opening and closing times must differ/, () => t('errors.sameTimes')],
  [/opening hours overlap on (\w+)/, (match) => t('errors.overlap', { day: weekdayName(match[1] as Weekday) })],
  [/default_duration_minutes or a duration/, () => t('errors.noLength')],
  [/min_party_size can't be larger/, () => t('errors.groupSizes')],
  [/reminder needs a different/, () => t('errors.sameReminder')],
  [/unknown placeholder\(s\) (.+?);/, (match) => t('errors.unknownWord', { words: match[1] })],
  [/broken placeholder/, () => t('errors.brokenWord')],
  [/unknown time zone/, () => t('errors.option')],
]

export function friendlyMessage(error: FieldError): string {
  const limit = /(\d+)/.exec(error.msg)?.[1] ?? ''
  switch (error.type) {
    case 'missing':
    case 'string_too_short':
      return t('errors.missing')
    case 'too_short':
      return t('errors.noItems')
    case 'string_too_long':
      return t('errors.tooLong', { limit })
    case 'enum':
    case 'literal_error':
      return t('errors.option')
    case 'int_parsing':
    case 'int_type':
    case 'int_from_float':
    case 'float_parsing':
    case 'decimal_parsing':
      return t('errors.number')
    case 'greater_than_equal':
      return t('errors.atLeast', { limit })
    case 'less_than_equal':
      return t('errors.atMost', { limit })
    case 'time_parsing':
    case 'time_type':
      return t('errors.time')
    case 'string_pattern_mismatch':
      return patternMessage(errorPath(error))
    default: {
      for (const [pattern, words] of RULES) {
        const match = pattern.exec(error.msg)
        if (match) return words(match)
      }
      return error.msg.replace(/^Value error, /, '').replace(/^./, (first) => first.toUpperCase())
    }
  }
}

function patternMessage(path: Path): string {
  const field = String(path[path.length - 1] ?? '')
  if (field.includes('phone')) return t('errors.phone')
  if (field.includes('email')) return t('errors.email')
  if (field === 'currency') return t('errors.option')
  return t('errors.format')
}

/** Field errors keyed by path ("services.0.name"); errors about the whole profile use "". */
export type ErrorMap = Map<string, string[]>

export function toErrorMap(errors: FieldError[]): ErrorMap {
  const map: ErrorMap = new Map()
  for (const error of errors) {
    const key = pathKey(errorPath(error))
    map.set(key, [...(map.get(key) ?? []), friendlyMessage(error)])
  }
  return map
}

/** How many errors sit at or under a path, for badges on editor sections. */
export function countUnder(map: ErrorMap, prefix: string): number {
  let count = 0
  for (const [key, messages] of map) {
    if (key === prefix || key.startsWith(`${prefix}.`)) count += messages.length
  }
  return count
}
