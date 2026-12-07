import { useOutletContext } from 'react-router'

import type { Profile } from '../../api/profiles'

export type { Profile }

/** The profile whose page is open, from `ProfileLayout`. */
export function useProfile(): Profile {
  return useOutletContext<Profile>()
}
