import { createContext, useContext } from 'react'

import type { ProfileDraft } from '../../../lib/useProfileDraft'

export const FormContext = createContext<ProfileDraft | null>(null)

/** The settings being edited on this page, for the fields on it. */
export function useForm(): ProfileDraft {
  const form = useContext(FormContext)
  if (!form) throw new Error('This field belongs on a setup page with a form.')
  return form
}
