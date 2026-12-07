// Colours for chart marks. Status-like keys use the reserved status colours (always shown
// with a label); everything else takes the categorical series in a fixed order, so a key
// keeps its colour whatever else is on the chart (dataviz: colour follows the entity).
import { toneFor, type Tone } from '../../lib/status'

export type Datum = { key: string; label: string; value: number; color?: string }

const TONE_COLOR: Record<Tone, string> = {
  good: 'var(--good)',
  bad: 'var(--bad)',
  warn: 'var(--warn)',
  info: 'var(--info)',
  brand: 'var(--brand)',
  neutral: 'var(--ink-3)',
}

export function statusColor(key: string): string {
  return TONE_COLOR[toneFor(key)]
}

const SERIES = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--series-4)']
const AGENTS = ['booking', 'knowledge', 'sentiment', 'followup', 'follow_up']

/** The four agents always get the same hue. */
export function agentColor(agent: string): string {
  const index = AGENTS.indexOf(agent)
  if (index < 0) return 'var(--ink-3)'
  return SERIES[Math.min(index, 3)]
}

export function total(data: Datum[]): number {
  return data.reduce((sum, item) => sum + item.value, 0)
}
