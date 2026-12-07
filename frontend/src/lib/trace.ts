// Turns one assistant turn's stored data (outcome, agent results, sentiment, timings) into
// lanes on a shared time axis for the turn trace (FR-08-03, FR-10-02).
//
// Timings are measured per stage, not as start/end times, so placement follows the
// orchestration graph (ADR-0005): speech-to-text first on calls; understanding and the
// sentiment check run side by side; agent tasks start once both are done and run in
// parallel; the reply is phrased after the agents; text-to-speech last. Whatever `total`
// holds beyond that (loading and saving the conversation) is shown as its own lane.

export type LaneKind = 'speech' | 'understand' | 'sentiment' | 'agent' | 'reply' | 'other'

export type Lane = {
  id: string
  kind: LaneKind
  label: string
  agent?: string
  start: number
  duration: number
  status?: string
  message?: string
}

export type Trace = {
  lanes: Lane[]
  total: number
  outcome?: string
  sentiment?: { label: string; confidence?: number; unsure: boolean }
  escalation: string[]
}

type Result = { agent?: unknown; status?: unknown; message?: unknown }

export type TurnData = {
  outcome?: unknown
  results?: unknown
  sentiment?: unknown
  escalation?: unknown
  timings?: unknown
}

const AGENT_NAMES: Record<string, string> = {
  booking: 'Booking agent',
  knowledge: 'Knowledge agent',
  sentiment: 'Sentiment check',
  followup: 'Follow-up agent',
  follow_up: 'Follow-up agent',
}

export function agentName(agent: string): string {
  return AGENT_NAMES[agent] ?? `${agent.charAt(0).toUpperCase()}${agent.slice(1).replaceAll('_', ' ')} agent`
}

function numberOr(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

export function buildTrace(data: TurnData): Trace {
  const timings = (typeof data.timings === 'object' && data.timings !== null ? data.timings : {}) as Record<string, unknown>
  const results = Array.isArray(data.results) ? (data.results as Result[]) : []
  const lanes: Lane[] = []

  const stt = numberOr(timings.stt)
  if (stt) lanes.push({ id: 'stt', kind: 'speech', label: 'Speech to text', start: 0, duration: stt })

  const understand = numberOr(timings.understand)
  const sentiment = numberOr(timings['agent.sentiment'])
  if ('understand' in timings) lanes.push({ id: 'understand', kind: 'understand', label: 'Understanding', start: stt, duration: understand })
  if ('agent.sentiment' in timings) lanes.push({ id: 'sentiment', kind: 'sentiment', label: 'Sentiment check', agent: 'sentiment', start: stt, duration: sentiment })

  // Agent tasks: "agent.<agent>.<task id>", matched to results of the same agent in order.
  const agentsStart = stt + Math.max(understand, sentiment)
  const remaining = [...results]
  let agentsEnd = agentsStart
  for (const [key, value] of Object.entries(timings)) {
    const match = /^agent\.([^.]+)\.(.+)$/.exec(key)
    if (!match) continue
    const [, agent, task] = match
    const at = remaining.findIndex((result) => result.agent === agent)
    const result = at >= 0 ? remaining.splice(at, 1)[0] : undefined
    const duration = numberOr(value)
    agentsEnd = Math.max(agentsEnd, agentsStart + duration)
    lanes.push({
      id: key,
      kind: 'agent',
      label: agentName(agent),
      agent,
      start: agentsStart,
      duration,
      status: typeof result?.status === 'string' ? result.status : undefined,
      message: typeof result?.message === 'string' ? result.message : task,
    })
  }
  // Results without a timing (older turns) still appear, without a bar.
  for (const result of remaining) {
    const agent = String(result.agent ?? 'agent')
    lanes.push({
      id: `result-${lanes.length}`,
      kind: 'agent',
      label: agentName(agent),
      agent,
      start: agentsStart,
      duration: 0,
      status: typeof result.status === 'string' ? result.status : undefined,
      message: typeof result.message === 'string' ? result.message : undefined,
    })
  }

  const reply = numberOr(timings.reply)
  const replyStart = agentsEnd
  if ('reply' in timings) lanes.push({ id: 'reply', kind: 'reply', label: 'Writing the reply', start: replyStart, duration: reply })

  const tts = numberOr(timings.tts)
  const ttsStart = replyStart + reply
  if (tts) lanes.push({ id: 'tts', kind: 'speech', label: 'Text to speech', start: ttsStart, duration: tts })

  const measuredEnd = Math.max(0, ...lanes.map((lane) => lane.start + lane.duration))
  const total = Math.max(numberOr(timings.total, measuredEnd), measuredEnd)
  const rest = total - measuredEnd
  if (lanes.length > 0 && rest >= 1) {
    lanes.push({ id: 'other', kind: 'other', label: 'Memory and saving', start: measuredEnd, duration: rest })
  }

  const sentimentData = (data.sentiment as { data?: { label?: unknown; confidence?: unknown; low_confidence?: unknown } } | null)?.data
  return {
    lanes,
    total,
    outcome: typeof data.outcome === 'string' ? data.outcome : undefined,
    sentiment:
      typeof sentimentData?.label === 'string'
        ? {
            label: sentimentData.label,
            confidence: typeof sentimentData.confidence === 'number' ? sentimentData.confidence : undefined,
            unsure: sentimentData.low_confidence === true,
          }
        : undefined,
    escalation: Array.isArray(data.escalation) ? data.escalation.map(String) : [],
  }
}
