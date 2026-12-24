// The admin console's API client (ADR-0015). Separate from the operator client in
// client.ts: its own token, kept under its own key, so logging in to one console never
// logs you in, or out, of the other.
import createClient, { type Middleware } from 'openapi-fetch'

import type { paths } from './schema'

import { API_URL } from './client'

const ADMIN_TOKEN_KEY = 'agentiq.admin-token'

export const adminTokenStore = {
  get(): string | null {
    try {
      return sessionStorage.getItem(ADMIN_TOKEN_KEY)
    } catch {
      return null
    }
  },
  set(token: string | null): void {
    try {
      if (token) sessionStorage.setItem(ADMIN_TOKEN_KEY, token)
      else sessionStorage.removeItem(ADMIN_TOKEN_KEY)
    } catch {
      // Storage blocked: the login lasts until the page reloads.
    }
  },
}

type Listener = () => void
const adminSessionEndedListeners = new Set<Listener>()

export function onAdminSessionEnded(listener: Listener): () => void {
  adminSessionEndedListeners.add(listener)
  return () => adminSessionEndedListeners.delete(listener)
}

const auth: Middleware = {
  onRequest({ request }) {
    const token = adminTokenStore.get()
    if (token) request.headers.set('Authorization', `Bearer ${token}`)
    return request
  },
  onResponse({ request, response }) {
    if (response.status === 401 && !request.url.endsWith('/admin/auth/login')) {
      adminTokenStore.set(null)
      adminSessionEndedListeners.forEach((listener) => listener())
    }
    return response
  },
}

export const adminApi = createClient<paths>({
  baseUrl: API_URL,
  fetch: (request) => globalThis.fetch(request),
})
adminApi.use(auth)
