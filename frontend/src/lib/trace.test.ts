import { buildTrace } from './trace'

describe('buildTrace (turn trace, FR-10-02)', () => {
  it('places stages on one axis the way the orchestrator runs them', () => {
    const trace = buildTrace({
      outcome: 'completed',
      results: [{ agent: 'booking', status: 'completed', message: 'Booked K7M2Q9' }],
      timings: { understand: 400, 'agent.sentiment': 120, 'agent.booking.t1': 100, reply: 300, total: 900 },
    })

    const byId = Object.fromEntries(trace.lanes.map((lane) => [lane.id, lane]))
    expect(byId.understand).toMatchObject({ start: 0, duration: 400 })
    expect(byId.sentiment).toMatchObject({ start: 0, duration: 120 })
    // Agents wait for understanding and the sentiment check, whichever is slower.
    expect(byId['agent.booking.t1']).toMatchObject({ start: 400, duration: 100, status: 'completed', message: 'Booked K7M2Q9' })
    expect(byId.reply).toMatchObject({ start: 500, duration: 300 })
    // The 100 ms not accounted for by a stage is shown, not hidden.
    expect(byId.other).toMatchObject({ start: 800, duration: 100 })
    expect(trace.total).toBe(900)
  })

  it('runs parallel agent tasks from the same point', () => {
    const trace = buildTrace({
      results: [
        { agent: 'knowledge', status: 'completed', message: 'Opening hours' },
        { agent: 'booking', status: 'needs_info', message: 'Which day?' },
      ],
      timings: { understand: 200, 'agent.booking.t1': 50, 'agent.knowledge.t2': 150, reply: 100, total: 450 },
    })
    const agents = trace.lanes.filter((lane) => lane.kind === 'agent')
    expect(agents.map((lane) => [lane.agent, lane.start, lane.status])).toEqual([
      ['booking', 200, 'needs_info'],
      ['knowledge', 200, 'completed'],
    ])
    expect(trace.lanes.find((lane) => lane.id === 'reply')?.start).toBe(350)
  })

  it('adds speech stages on calls and reads the sentiment verdict', () => {
    const trace = buildTrace({
      sentiment: { data: { label: 'negative', confidence: 0.91, low_confidence: false } },
      escalation: ['negative_sentiment'],
      timings: { stt: 600, understand: 100, reply: 100, tts: 300, total: 1100 },
    })
    expect(trace.lanes.map((lane) => lane.id)).toEqual(['stt', 'understand', 'reply', 'tts'])
    expect(trace.lanes[1].start).toBe(600)
    expect(trace.sentiment).toEqual({ label: 'negative', confidence: 0.91, unsure: false })
    expect(trace.escalation).toEqual(['negative_sentiment'])
  })

  it('copes with turns that stored nothing', () => {
    expect(buildTrace({})).toEqual({ lanes: [], total: 0, outcome: undefined, sentiment: undefined, escalation: [] })
  })
})
