import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'

import { AuthProvider } from '../api/auth'
import { adminTokenStore } from '../api/admin-client'
import { tokenStore } from '../api/client'
import { AppRoutes } from '../App'
import { ToastProvider } from '../components/ui'

export const OPERATOR = {
  id: 'op-1',
  tenant_id: 'tenant-1',
  email: 'sara@grand.test',
  full_name: 'Sara Khan',
  is_active: true,
  last_login_at: null,
}

export const ADMIN = {
  id: 'admin-1',
  email: 'team@agentiq.test',
  full_name: 'Nadia Rehman',
  last_login_at: null,
}

/** The whole app at `path`: logged in as an operator unless `loggedIn` is false, and as
 * an administrator of the admin console only if `admin` is true. */
export function renderApp(path: string, { loggedIn = true, admin = false } = {}) {
  tokenStore.set(loggedIn ? 'test-token' : null)
  adminTokenStore.set(admin ? 'admin-token' : null)
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  const user = userEvent.setup()
  const view = render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <ToastProvider>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return { user, ...view }
}
