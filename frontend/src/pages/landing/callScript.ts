// The landing page's sample call: one synthetic conversation with the Grand Lahore Hotel
// example profile (backend/app/profiles/examples/hotel.yaml), written to show how the
// orchestrator and the specialist agents behave (ADR-0005, 0006, 0007). Timings are
// illustrative, not measurements; the page labels them so.

export type AgentKey = 'orchestrator' | 'booking' | 'knowledge' | 'sentiment' | 'followup'

export type TraceLane = { label: string; agent: AgentKey | 'reply'; start: number; duration: number }

export type Note = {
  title: string
  body: string
  /** Agents this step involves; they light up on the switchboard. */
  agents: AgentKey[]
  chips?: { label: string; tone?: 'good' | 'warn' | 'bad' | 'info' }[]
  trace?: TraceLane[]
  /** Something the operator will find on the dashboard afterwards. */
  event?: { label: string; tone: 'good' | 'info' | 'bad' }
}

export type Step = {
  id: string
  speaker: 'caller' | 'agentiq'
  text: string
  note: Note
}

export const AGENTS: { key: AgentKey; label: string; role: string; color: string }[] = [
  { key: 'orchestrator', label: 'Orchestrator', role: 'Understands and plans', color: 'var(--brand)' },
  { key: 'booking', label: 'Booking', role: 'Availability, holds, changes', color: 'var(--series-1)' },
  { key: 'knowledge', label: 'Knowledge', role: 'Answers from your documents', color: 'var(--series-2)' },
  { key: 'sentiment', label: 'Sentiment & Complaint', role: 'Reads every message', color: 'var(--series-3)' },
  { key: 'followup', label: 'Follow-up', role: 'Confirmations and reminders', color: 'var(--series-4)' },
]

export const STEPS: Step[] = [
  {
    id: 'c1',
    speaker: 'caller',
    text: 'Hi, I need a deluxe room for this Friday, two nights. And is breakfast included?',
    note: {
      title: 'Two requests in one sentence',
      body: 'Understanding and the sentiment check start at the same moment. Understanding finds two intents and splits them into independent subtasks.',
      agents: ['orchestrator', 'sentiment'],
      chips: [{ label: 'book_room' }, { label: 'ask_question' }, { label: 'neutral 0.91', tone: 'good' }],
    },
  },
  {
    id: 'a1',
    speaker: 'agentiq',
    text: 'A deluxe room is free from Friday at 2 pm to Sunday at noon, and yes, breakfast is included with every stay. Shall I book it? May I have your name?',
    note: {
      title: 'Booking and Knowledge run side by side',
      body: 'The Booking agent checks the profile’s deluxe rooms for those nights; the Knowledge agent finds the answer in the business profile. The reply is written from both results.',
      agents: ['orchestrator', 'booking', 'knowledge'],
      trace: [
        { label: 'Understanding', agent: 'orchestrator', start: 0, duration: 420 },
        { label: 'Sentiment', agent: 'sentiment', start: 0, duration: 180 },
        { label: 'Booking', agent: 'booking', start: 420, duration: 590 },
        { label: 'Knowledge', agent: 'knowledge', start: 420, duration: 440 },
        { label: 'Reply', agent: 'reply', start: 1010, duration: 470 },
      ],
    },
  },
  {
    id: 'c2',
    speaker: 'caller',
    text: 'Yes please, it’s Ahmed Raza. Can you text me the confirmation?',
    note: {
      title: 'The conversation remembers',
      body: 'The booking draft from the last turn is in the conversation’s memory, so the name is all the Booking agent still needs.',
      agents: ['orchestrator', 'booking', 'sentiment'],
      chips: [{ label: 'confirm_booking' }, { label: 'positive 0.84', tone: 'good' }],
    },
  },
  {
    id: 'a2',
    speaker: 'agentiq',
    text: 'Done, Ahmed. Your reference is GLH-4821, and a confirmation is on its way by text message.',
    note: {
      title: 'A booking, then a follow-up nobody had to send',
      body: 'Saving the booking writes a booking event. The Follow-up agent picks it up outside the call and queues the SMS confirmation.',
      agents: ['booking', 'followup'],
      trace: [
        { label: 'Understanding', agent: 'orchestrator', start: 0, duration: 380 },
        { label: 'Sentiment', agent: 'sentiment', start: 0, duration: 170 },
        { label: 'Booking', agent: 'booking', start: 380, duration: 520 },
        { label: 'Reply', agent: 'reply', start: 900, duration: 410 },
      ],
      event: { label: 'Booking GLH-4821 confirmed · SMS queued', tone: 'good' },
    },
  },
  {
    id: 'c3',
    speaker: 'caller',
    text: 'Last time your airport shuttle never showed up. I waited an hour. This is the second time!',
    note: {
      title: 'A complaint wins over everything',
      body: 'The sentiment check reads a strong negative and a complaint phrase. The profile’s escalation rule fires, so no agent task runs this turn.',
      agents: ['sentiment', 'orchestrator'],
      chips: [{ label: 'negative 0.93', tone: 'bad' }, { label: 'complaint', tone: 'warn' }, { label: 'escalate', tone: 'bad' }],
    },
  },
  {
    id: 'a3',
    speaker: 'agentiq',
    text: 'I’m really sorry about that. I’ve passed this to our duty manager, who will call you back shortly.',
    note: {
      title: 'Handed to a person, with the context',
      body: 'The reply is the profile’s hand-off message. An escalation record opens on the dashboard with the conversation attached, and the team is notified.',
      agents: ['orchestrator'],
      trace: [
        { label: 'Understanding', agent: 'orchestrator', start: 0, duration: 390 },
        { label: 'Sentiment', agent: 'sentiment', start: 0, duration: 210 },
        { label: 'Escalate', agent: 'sentiment', start: 390, duration: 90 },
        { label: 'Hand-off', agent: 'reply', start: 480, duration: 60 },
      ],
      event: { label: 'Escalation opened · waiting for a call-back', tone: 'bad' },
    },
  },
]
