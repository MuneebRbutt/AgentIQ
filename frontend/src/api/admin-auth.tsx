import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

import { AdminAuthContext, type Admin } from './admin-auth-context'
import { adminApi, adminTokenStore, onAdminSessionEnded } from './admin-client'
import { unwrap } from './client'

const SESSION_ENDED = 'Your session has ended. Please log in again.'

/** The administrator's login for the admin console (ADR-0015). */
export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [admin, setAdmin] = useState<Admin | null>(null)
  const [checking, setChecking] = useState(() => adminTokenStore.get() !== null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (!adminTokenStore.get()) return
    let cancelled = false
    unwrap(adminApi.GET('/api/v1/admin/auth/me'))
      .then((me) => !cancelled && setAdmin(me))
      .catch(() => !cancelled && adminTokenStore.set(null))
      .finally(() => !cancelled && setChecking(false))
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(
    () =>
      onAdminSessionEnded(() => {
        setAdmin(null)
        setNotice(SESSION_ENDED)
        queryClient.removeQueries({ queryKey: ['admin'] })
      }),
    [queryClient],
  )

  const login = useCallback(
    async (email: string, password: string) => {
      const token = await unwrap(adminApi.POST('/api/v1/admin/auth/login', { body: { email, password } }))
      adminTokenStore.set(token.access_token)
      queryClient.removeQueries({ queryKey: ['admin'] })
      setNotice(null)
      setAdmin(token.admin)
    },
    [queryClient],
  )

  const logout = useCallback(async () => {
    try {
      await adminApi.POST('/api/v1/admin/auth/logout')
    } finally {
      adminTokenStore.set(null)
      setAdmin(null)
      queryClient.removeQueries({ queryKey: ['admin'] })
    }
  }, [queryClient])

  const value = useMemo(() => ({ admin, checking, notice, login, logout }), [admin, checking, notice, login, logout])
  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>
}
