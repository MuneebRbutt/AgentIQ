import { describe, expect, it } from 'vitest'

import { readiness, servicesOf, suggestPassword } from './platform'

const business = (profiles: number, unreachable_profiles: number) => ({ profiles, unreachable_profiles })

describe('readiness', () => {
  it('needs an assistant, and a way to reach each one', () => {
    expect(readiness(business(0, 0))).toBe('noAssistant')
    expect(readiness(business(1, 1))).toBe('noNumber')
    expect(readiness(business(3, 1))).toBe('noNumber')
    expect(readiness(business(3, 0))).toBe('ready')
  })
})

describe('servicesOf', () => {
  it('calls a service set up only when every setting behind it is', () => {
    const status = (key: string, configured: boolean) => ({ key, configured, name: key, detail: '' })
    const services = servicesOf([status('llm', true), status('twilio', true), status('public_url', false), status('stt', true), status('tts', true), status('email', false), status('sentiment', true)])
    expect(services.map((service) => service.on)).toEqual([true, false, true, false, true])
  })
})

describe('suggestPassword', () => {
  it('is long, readable and different every time', () => {
    const first = suggestPassword()
    expect(first).toMatch(/^[a-zA-Z2-9]{4}-[a-zA-Z2-9]{4}-[a-zA-Z2-9]{4}$/)
    expect(first).not.toMatch(/[0O1lI]/)
    expect(suggestPassword()).not.toBe(first)
  })
})
