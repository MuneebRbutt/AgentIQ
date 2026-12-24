// The pages of one business profile, with the key that jumps to each one ("g" then the
// key). The sidebar, the command palette and the shortcuts list all read this table.

export type ProfilePage = { segment: string; label: string; key: string; group: 'Monitor' | 'Operate' | 'Configure'; hint: string }

export const PROFILE_PAGES: ProfilePage[] = [
  { segment: '', label: 'Overview', key: 'o', group: 'Monitor', hint: 'How the assistant is doing' },
  { segment: 'conversations', label: 'Conversations', key: 'c', group: 'Monitor', hint: 'Every conversation with its trace' },
  { segment: 'escalations', label: 'Escalations', key: 'e', group: 'Monitor', hint: 'Customers waiting for a person' },
  { segment: 'bookings', label: 'Bookings', key: 'b', group: 'Operate', hint: 'Bookings made by the assistant or your team' },
  { segment: 'follow-ups', label: 'Follow-ups', key: 'f', group: 'Operate', hint: 'Confirmations, reminders, feedback' },
  { segment: 'console', label: 'Test console', key: 't', group: 'Operate', hint: 'Talk to the assistant yourself' },
  { segment: 'settings', label: 'Settings', key: 's', group: 'Configure', hint: 'Services, hours, rules' },
  { segment: 'knowledge', label: 'Knowledge', key: 'k', group: 'Configure', hint: 'Documents the assistant answers from' },
  { segment: 'channels', label: 'Calls, SMS & email', key: 'h', group: 'Configure', hint: 'Numbers and addresses' },
]

export function profilePath(profileId: string, segment: string): string {
  return segment ? `/app/profiles/${profileId}/${segment}` : `/app/profiles/${profileId}`
}

/** True when the key press happened while typing, so shortcuts stay out of the way. */
export function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}
