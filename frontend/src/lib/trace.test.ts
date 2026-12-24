import { describe, expect, it } from 'vitest'

import { exchangesOf, moodStory } from './exchanges'
import { buildTrace, resultOf } from './trace'

describe('how a reply was made (FR-10-02)', () => {
  it('places the steps on one line the way the assistant works', () => {
    const trace = buildTrace({
      outcome: 'answered',
      understanding: { subtasks: [{ agent: 'booking' }] },
      sentiment: { data: { label: 'positive', confidence: 0.91, low_confidence: false } },
      results: [{ agent: 'booking', status: 'completed', message: 'Booked K7M2Q9' }],
      timings: { understand: 400, 'agent.sentiment': 120, 'agent.booking.t1': 100, reply: 300, total: 900 },
    })
    const step = Object.fromEntries(trace.steps.map((item) => [item.id, item]))
    expect(step.understand).toMatchObject({ start: 0, duration: 400, did: 'Understood: it is about a booking' })
    expect(step.mood).toMatchObject({ start: 0, duration: 120, did: 'Sounded happy, 91% sure' })
    // Agents wait for understanding and the mood, whichever is slower.
    expect(step['agent.booking.t1']).toMatchObject({ kind: 'booking', start: 400, duration: 100, did: 'Booked K7M2Q9' })
    expect(step.reply).toMatchObject({ start: 500, duration: 300 })
    // The 100 ms no step accounts for is shown, not hidden.
    expect(step.save).toMatchObject({ start: 800, duration: 100 })
    expect(trace.total).toBe(900)
    expect(trace.unused).toEqual(['answers'])
  })

  it('starts agents that work side by side at the same moment', () => {
    const trace = buildTrace({
      results: [
        { agent: 'knowledge', status: 'completed', message: 'Opening hours' },
        { agent: 'booking', status: 'needs_info', message: 'Which day?' },
      ],
      timings: { understand: 200, 'agent.booking.t1': 50, 'agent.knowledge.t2': 150, reply: 100, total: 450 },
    })
    const agents = trace.steps.filter((step) => step.kind === 'booking' || step.kind === 'answers')
    expect(agents.map((step) => [step.kind, step.start, step.did])).toEqual([
      ['booking', 200, 'Which day?'],
      ['answers', 200, 'Opening hours'],
    ])
    expect(trace.steps.find((step) => step.id === 'reply')?.start).toBe(350)
    expect(trace.unused).toEqual([])
  })

  it('adds hearing and speaking around the thinking on a call', () => {
    const trace = buildTrace({ timings: { stt: 600, understand: 100, reply: 100, tts: 300, total: 200 } })
    expect(trace.steps.map((step) => [step.id, step.start])).toEqual([
      ['hear', 0],
      ['understand', 600],
      ['reply', 700],
      ['speak', 800],
    ])
    expect(trace.total).toBe(1100)
  })

  it('copes with replies that stored nothing', () => {
    expect(buildTrace({})).toMatchObject({ steps: [], total: 0, handedOff: false })
  })

  it('says what a reply led to', () => {
    const booking = (status: string, data = {}) => ({ outcome: 'answered', results: [{ agent: 'booking', status, data }] })
    expect(resultOf(booking('completed', { booking_id: 'b1', status: 'confirmed' }))).toBe('Booking saved')
    expect(resultOf(booking('completed', { booking_id: 'b1', status: 'cancelled' }))).toBe('Booking cancelled')
    expect(resultOf(booking('completed', { free_times: ['10:00'] }))).toBe('Answered')
    expect(resultOf(booking('needs_confirmation'))).toBe('Offered it and asked first')
    expect(resultOf({ outcome: 'handoff' })).toBe('Your team was alerted')
    expect(resultOf(undefined)).toBe('No reply')
  })
})

describe('how a customer felt', () => {
  const said = (seq: number, text: string) => ({ seq, role: 'customer' as const, text, data: {}, created_at: '2026-10-22T05:00:00Z' })
  const answered = (seq: number, text: string) => ({ ...said(seq, text), role: 'assistant' as const })
  const sounded = (turn_seq: number, label: 'positive' | 'neutral' | 'negative') => ({
    turn_seq, label, confidence: 0.9, scores: {}, model: 'm', low_confidence: false, complaint: false, reasons: [],
  })

  it('pairs each message with its mood and its reply', () => {
    const exchanges = exchangesOf({
      turns: [said(1, 'Hello'), answered(2, 'Hi'), said(3, 'Yes'), said(4, 'Still there?')],
      sentiment: [sounded(1, 'neutral'), sounded(3, 'positive')],
    })
    expect(exchanges.map((exchange) => [exchange.said, exchange.mood, exchange.reply?.text])).toEqual([
      ['Hello', 'calm', 'Hi'],
      ['Yes', 'happy', undefined],
      ['Still there?', null, undefined],
    ])
    expect(moodStory(exchanges)).toBe('Calm at first, then happy.')
    expect(moodStory(exchanges.slice(0, 1))).toBe('Calm all the way through.')
  })
})
