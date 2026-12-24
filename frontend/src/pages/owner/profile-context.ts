import { useOutletContext } from 'react-router'

import type { Profile } from '../../api/profiles'

/** The business that is open, loaded once by ProfileLayout for every page inside it. */
export function useProfile(): Profile {
  return useOutletContext<Profile>()
}
