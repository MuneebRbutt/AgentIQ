// How one reply was made, step by step, from what the assistant's turn stored (FR-08-03,
// FR-10-02): the outcome, what each agent answered and how long every step took.
//
// Timings are measured per step, not as start and end times, so placement follows how the
// assistant works (ADR-0005): on a call the words are written down first; understanding and
// the mood check run side by side; agents start once both are done and work in parallel;
// the reply is put together after them; on a call it is spoken last. What `total` holds
// beyond that is saving the conversation.
import { lookup, t } from '../i18n'
import { moodOf, moodWord } from './mood'

export type StepKind = 'hear' | 'understand' | 'mood' | 'booking' | 'answers' | 'reply' | 'speak' | 'save'

export type Step = { id: string; kind: StepKind; start: number; duration: number; did: string }

export type Trace = {
  steps: Step[]
  total: number
  handedOff: boolean
  /** Agents that had nothing to do for this message. */
  unused: ('booking' | 'answers')[]
}

type Result = { agent?: string; status?: string; message?: string; data?: Record<string, unknown> }
type Subtask = { agent?: string }
export type TurnData = {
  outcome?: unknown
  understanding?: { subtasks?: Subtask[]; confirmation?: string | null } | null
  results?: Result[]
  sentiment?: Result | null
  timings?: Record<string, unknown>
}

const KIND: Record<string, 'booking' | 'answers'> = { booking: 'booking', knowledge: 'answers' }

function ms(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

export function buildTrace(stored: Record<string, unknown>): Trace {
  const data = stored as TurnData
  const timings = data.timings ?? {}
  const results = Array.isArray(data.results) ? [...data.results] : []
  const handedOff = data.outcome === 'handoff'
  const steps: Step[] = []

  const heard = ms(timings.stt)
  if (heard) steps.push({ id: 'hear', kind: 'hear', start: 0, duration: heard, did: t('conversations.did.heard') })
  const understand = ms(timings.understand)
  const mood = ms(timings['agent.sentiment'])
  if ('understand' in timings) steps.push({ id: 'understand', kind: 'understand', start: heard, duration: understand, did: understood(data) })
  if ('agent.sentiment' in timings) steps.push({ id: 'mood', kind: 'mood', start: heard, duration: mood, did: sounded(data.sentiment) })

  const agentsStart = heard + Math.max(understand, mood)
  let end = agentsStart
  // "agent.<agent>.<task>", matched to that agent's results in order.
  for (const [key, value] of Object.entries(timings)) {
    const agent = /^agent\.([^.]+)\..+$/.exec(key)?.[1]
    const kind = agent && KIND[agent]
    if (!kind) continue
    const found = results.findIndex((result) => result.agent === agent)
    const result = found >= 0 ? results.splice(found, 1)[0] : undefined
    const duration = ms(value)
    end = Math.max(end, agentsStart + duration)
    steps.push({ id: key, kind, start: agentsStart, duration, did: result?.message || t('conversations.did.worked') })
  }

  const reply = ms(timings.reply)
  if ('reply' in timings || handedOff) {
    const did = handedOff ? t('conversations.did.handedOff') : data.outcome === 'clarify' ? t('conversations.did.askedAgain') : t('conversations.did.replied')
    steps.push({ id: 'reply', kind: 'reply', start: end, duration: reply, did })
    end += reply
  }
  const spoken = ms(timings.tts)
  if (spoken) {
    steps.push({ id: 'speak', kind: 'speak', start: end, duration: spoken, did: t('conversations.did.spoke') })
    end += spoken
  }
  // On a call `total` covers the thinking; hearing and speaking are measured beside it.
  const total = Math.max(end, heard + ms(timings.total) + spoken)
  if (steps.length > 0 && total - end >= 10) steps.push({ id: 'save', kind: 'save', start: end, duration: total - end, did: t('conversations.did.saved') })

  const used = new Set(steps.map((step) => step.kind))
  return { steps, total, handedOff, unused: (['booking', 'answers'] as const).filter((kind) => !used.has(kind)) }
}

function understood({ understanding, outcome }: TurnData): string {
  if (understanding?.confirmation === 'yes') return t('conversations.did.saidYes')
  if (understanding?.confirmation === 'no') return t('conversations.did.saidNo')
  const agents = new Set((understanding?.subtasks ?? []).map((task) => task.agent))
  if (agents.has('booking') && agents.has('knowledge')) return t('conversations.did.wantsBoth')
  if (agents.has('booking')) return t('conversations.did.wantsBooking')
  if (agents.has('knowledge')) return t('conversations.did.wantsAnswer')
  return outcome === 'clarify' ? t('conversations.did.notClear') : t('conversations.did.read')
}

function sounded(sentiment: Result | null | undefined): string {
  const { label, confidence, low_confidence: unsure } = sentiment?.data ?? {}
  if (typeof label !== 'string') return t('conversations.did.moodRead')
  const mood = moodWord(moodOf(label)).toLowerCase()
  if (unsure === true) return t('conversations.did.moodUnsure', { mood })
  return t('conversations.did.mood', { mood, percent: Math.round(ms(confidence) * 100) })
}

/** What a reply led to, in a few words, for the card of the message it answers. */
export function resultOf(stored: Record<string, unknown> | undefined): string {
  if (!stored) return t('conversations.result.none')
  const data = stored as TurnData
  if (data.outcome === 'handoff') return t('conversations.result.handoff')
  if (data.outcome === 'clarify') return t('conversations.result.clarify')
  const results = data.results ?? []
  const booking = results.find((result) => result.agent === 'booking')
  if (booking?.status === 'completed' && booking.data?.booking_id) {
    return booking.data.status === 'cancelled' ? t('conversations.result.cancelled') : t('conversations.result.saved')
  }
  const status = booking?.status ?? results[0]?.status
  return (status && lookup('results', status)) ?? t('conversations.result.answered')
}
