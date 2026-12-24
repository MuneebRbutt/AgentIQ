// The language of the screens. `t('login.title')` gives the words; `t` checks the key while
// you type. main.tsx loads the language before any page, so `t` works anywhere, including
// in constants at the top of a file. Changing the language reloads the page.
import { en, type Plural, type Texts } from './en'

type Language = {
  name: string // in the language itself, for a language menu
  dir: 'ltr' | 'rtl'
  // Dates and numbers. Undefined follows the browser, which also picks 12 or 24 hours.
  locale?: string
  load: () => Promise<Texts>
}

// Ready for: ur: { name: 'اردو', dir: 'rtl', locale: 'ur-PK', load: () => import('./ur')... }
export const LANGUAGES = {
  en: { name: 'English', dir: 'ltr', load: () => Promise.resolve(en) },
} satisfies Record<string, Language>

export type LanguageCode = keyof typeof LANGUAGES

const KEY = 'agentiq.language'

type Leaves<T, Leaf> = { [K in keyof T & string]: T[K] extends Leaf ? K : T[K] extends Plural | string ? never : `${K}.${Leaves<T[K], Leaf>}` }[keyof T & string]
export type TextKey = Leaves<Texts, string>
export type PluralKey = Leaves<Texts, Plural>
type Values = Record<string, string | number>

let texts: Texts = en

function saved(): LanguageCode {
  try {
    const code = localStorage.getItem(KEY)
    if (code && Object.hasOwn(LANGUAGES, code)) return code as LanguageCode
  } catch {
    // Storage blocked: English.
  }
  return 'en'
}

export const language: LanguageCode = saved()
const current: Language = LANGUAGES[language]
export const locale = current.locale

/** Load the chosen language and turn the page the right way round. Called once, first. */
export async function startLanguage(): Promise<void> {
  texts = await current.load()
  document.documentElement.lang = language
  document.documentElement.dir = current.dir
}

export function setLanguage(code: LanguageCode): void {
  if (code === language) return
  try {
    localStorage.setItem(KEY, code)
  } catch {
    return // It couldn't be remembered, so reloading would change nothing.
  }
  window.location.reload()
}

function find(key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], texts)
}

function fill(text: string, values: Values | undefined): string {
  return values ? text.replace(/\{(\w+)\}/g, (whole, name: string) => String(values[name] ?? whole)) : text
}

/** The words for a key: t('palette.nothing', { query }). */
export function t(key: TextKey, values?: Values): string {
  return fill(find(key) as string, values)
}

/** Words that depend on a number: tn('home.waiting', 3) → "3 customers are waiting for you." */
export function tn(key: PluralKey, count: number, values?: Values): string {
  const forms = find(key) as Plural
  const form = new Intl.PluralRules(locale ?? language).select(count) === 'one' ? forms.one : forms.other
  return fill(form, { ...values, count: new Intl.NumberFormat(locale).format(count) })
}

/** The words for a value that comes from the API, or undefined if there are none. */
export function lookup(group: 'status' | 'channels' | 'reasons' | 'results' | 'admin.missing' | 'admin.missingDetail' | 'admin.demos.kind', value: string): string | undefined {
  const words = find(group) as Record<string, string>
  return Object.hasOwn(words, value) ? words[value] : undefined
}
