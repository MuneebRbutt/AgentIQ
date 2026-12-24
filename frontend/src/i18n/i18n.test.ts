import { afterEach, describe, expect, it, vi } from 'vitest'

import { LANGUAGES, startLanguage, t, tn } from '.'
import { customerLabel, summaryLine } from '../lib/conversations'
import { labelFor } from '../lib/status'

const SOURCES = import.meta.glob<string>(['../**/*.{ts,tsx}', '!../**/*.test.*', '!../api/schema.d.ts'], { query: '?raw', import: 'default', eager: true })

/** Every text with the {values} it uses, by key. */
function placeholders(node: object, path = ''): Record<string, string> {
  return Object.entries(node).reduce<Record<string, string>>((all, [key, value]) => {
    if (typeof value === 'string') all[path + key] = [...value.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join(' ')
    else Object.assign(all, placeholders(value as object, `${path}${key}.`))
    return all
  }, {})
}

describe('screen texts', () => {
  it('fills in values and picks the right plural', () => {
    expect(t('palette.nothing', { query: 'salt' })).toBe('Nothing matches “salt”.')
    expect(tn('profiles.lines', 1)).toBe('1 business line')
    expect(tn('profiles.lines', 3)).toBe('3 business lines')
    expect(labelFor('needs_confirmation')).toBe('Awaiting yes')
    expect(labelFor('some_new_status')).toBe('Some new status')
  })

  it('has every text, with the same values, in every language', async () => {
    const english = placeholders(await LANGUAGES.en.load())
    expect(Object.keys(english).length).toBeGreaterThan(100)
    for (const language of Object.values(LANGUAGES)) expect(placeholders(await language.load())).toEqual(english)
  })

  it('says what a conversation was about', () => {
    const session = { customer_name: null, customer_phone: null, customer_email: 'a@b.co', summary: null }
    const summary = { kind: 'booked' as const, starts_at: '2026-10-22T05:00:00Z', service_id: 's', booking_id: null, question: null }
    expect(customerLabel(session)).toBe('a@b.co')
    expect(customerLabel({ ...session, customer_email: null })).toBe('Unknown customer')
    expect(summaryLine(session, 'Asia/Karachi')).toBeNull()
    expect(summaryLine({ ...session, summary }, 'Asia/Karachi')).toMatch(/^Booked .*22.*10:00/)
    const asked = { ...summary, kind: 'asked' as const, starts_at: null, question: 'Is there parking?' }
    expect(summaryLine({ ...session, summary: asked }, 'Asia/Karachi')).toBe('Asked “Is there parking?”')
  })
})

describe('right-to-left', () => {
  afterEach(() => {
    vi.resetModules()
    localStorage.clear()
  })

  it('sets the language and direction of the page', async () => {
    document.documentElement.removeAttribute('dir')
    await startLanguage()
    expect(document.documentElement).toHaveAttribute('lang', 'en')
    expect(document.documentElement).toHaveAttribute('dir', 'ltr')
  })

  it('ignores a saved language it does not have', async () => {
    localStorage.setItem('agentiq.language', 'toString')
    vi.resetModules()
    expect((await import('.')).language).toBe('en')
  })

  // ms-2, not ml-2: start and end follow the language, left and right don't. Centring
  // (left-1/2) and what a rtl: class corrects on the same line are fine.
  it('uses no left or right classes in the layout', () => {
    const side = /(?<![\w-])-?(?:m[lr]|p[lr]|border-[lr]|rounded-(?:[lr]|t[lr]|b[lr]))-[\w[]|(?<![\w-])(?:border-[lr]|text-left|text-right|float-left|float-right)(?![\w-])|(?<![\w-])-?(?:left|right)-(?!1\/2)[\d[]/
    expect(Object.keys(SOURCES).length).toBeGreaterThan(50)
    const found = Object.entries(SOURCES).flatMap(([file, source]) =>
      source.split('\n').flatMap((line, index) => (side.test(line) && !line.includes('rtl:') ? [`${file}:${index + 1} ${line.trim()}`] : [])),
    )
    expect(found).toEqual([])
  })
})
