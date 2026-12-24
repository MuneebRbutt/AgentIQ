import { createContext, useContext } from 'react'

import type { Schemas } from './client'

export type Admin = Schemas['AdminOut']

export type AdminAuthState = {
  admin: Admin | null
  /** True while a stored login is being checked on page load. */
  checking: boolean
  /** Why the administrator was sent back to the login page, if they didn't log out. */
  notice: string | null
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

export const AdminAuthContext = createContext<AdminAuthState | null>(null)

export function useAdminAuth(): AdminAuthState {
  const state = useContext(AdminAuthContext)
  if (!state) throw new Error('useAdminAuth must be used inside <AdminAuthProvider>')
  return state
}
