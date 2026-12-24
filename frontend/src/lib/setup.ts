// The pages of the assistant's setup, in the order of the menu, and which part of the
// profile each of them edits.
export const SETUP_GROUPS = [
  { id: 'about', pages: ['business', 'services', 'hours'] },
  { id: 'bookings', pages: ['bookable', 'rules'] },
  { id: 'says', pages: ['questions', 'documents', 'voice'] },
  { id: 'team', pages: ['alerts', 'messages'] },
  { id: 'live', pages: ['channels', 'try'] },
] as const

export type SetupPageId = (typeof SETUP_GROUPS)[number]['pages'][number]

const PAGE_OF: Record<string, SetupPageId> = {
  services: 'services',
  opening_hours: 'hours',
  resources: 'bookable',
  booking_rules: 'rules',
  policies: 'questions',
  faqs: 'questions',
  assistant: 'voice',
  escalation: 'alerts',
  follow_up: 'messages',
}

/** Where a problem is fixed: "services.0.name" on the Services page. */
export function pageOf(key: string): SetupPageId {
  return PAGE_OF[key.split('.')[0]] ?? 'business'
}
