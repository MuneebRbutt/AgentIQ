import { t } from '../i18n'

// The pages of one business profile, with the key that jumps to each one ("g" then the
// key). The sidebar, the command palette and the shortcuts list all read this table.

export type ProfilePage = { segment: string; label: string; key: string; group: 'monitor' | 'operate' | 'configure'; hint: string }

export const PROFILE_PAGES: ProfilePage[] = [
  { segment: '', label: t('nav.pages.overview'), key: 'o', group: 'monitor', hint: t('nav.hints.overview') },
  { segment: 'conversations', label: t('nav.pages.conversations'), key: 'c', group: 'monitor', hint: t('nav.hints.conversations') },
  { segment: 'escalations', label: t('nav.pages.escalations'), key: 'e', group: 'monitor', hint: t('nav.hints.escalations') },
  { segment: 'bookings', label: t('nav.pages.bookings'), key: 'b', group: 'operate', hint: t('nav.hints.bookings') },
  { segment: 'follow-ups', label: t('nav.pages.followUps'), key: 'f', group: 'operate', hint: t('nav.hints.followUps') },
  { segment: 'console', label: t('nav.pages.console'), key: 't', group: 'operate', hint: t('nav.hints.console') },
  { segment: 'settings', label: t('nav.pages.settings'), key: 's', group: 'configure', hint: t('nav.hints.settings') },
  { segment: 'knowledge', label: t('nav.pages.knowledge'), key: 'k', group: 'configure', hint: t('nav.hints.knowledge') },
  { segment: 'channels', label: t('nav.pages.channels'), key: 'h', group: 'configure', hint: t('nav.hints.channels') },
]

export function profilePath(profileId: string, segment: string): string {
  return segment ? `/app/profiles/${profileId}/${segment}` : `/app/profiles/${profileId}`
}

/** True when the key press happened while typing, so shortcuts stay out of the way. */
export function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}
