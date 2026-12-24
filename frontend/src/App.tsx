import { lazy, Suspense } from 'react'
import type { ComponentType } from 'react'
import { Navigate, Outlet, Route, Routes, useParams } from 'react-router'

import { AdminAuthProvider } from './api/admin-auth'
import { AdminShell } from './components/admin/AdminShell'
import { AppShell } from './components/shell/AppShell'
import { Loading } from './components/ui'
import { t } from './i18n'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'

// Each screen is its own chunk, loaded when first opened (route-level code splitting).
function page<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
  return lazy(async () => ({ default: (await load())[name] }))
}

const LandingPage = page(() => import('./pages/LandingPage'), 'LandingPage')
const AdminLoginPage = page(() => import('./pages/admin/AdminLoginPage'), 'AdminLoginPage')
const AdminOverviewPage = page(() => import('./pages/admin/AdminOverviewPage'), 'AdminOverviewPage')
const AdminBusinessesPage = page(() => import('./pages/admin/AdminBusinessesPage'), 'AdminBusinessesPage')
const AdminBusinessPage = page(() => import('./pages/admin/AdminBusinessPage'), 'AdminBusinessPage')
const ProfilesPage = page(() => import('./pages/ProfilesPage'), 'ProfilesPage')
const NewProfilePage = page(() => import('./pages/NewProfilePage'), 'NewProfilePage')
const ProfileLayout = page(() => import('./pages/profile/ProfileLayout'), 'ProfileLayout')
const OverviewPage = page(() => import('./pages/profile/OverviewPage'), 'OverviewPage')
const SettingsPage = page(() => import('./pages/profile/SettingsPage'), 'SettingsPage')
const KnowledgePage = page(() => import('./pages/profile/KnowledgePage'), 'KnowledgePage')
const ChannelsPage = page(() => import('./pages/profile/ChannelsPage'), 'ChannelsPage')
const ConsolePage = page(() => import('./pages/profile/ConsolePage'), 'ConsolePage')
const ConversationsPage = page(() => import('./pages/profile/ConversationsPage'), 'ConversationsPage')
const ConversationDetailPage = page(() => import('./pages/profile/ConversationDetailPage'), 'ConversationDetailPage')
const EscalationsPage = page(() => import('./pages/profile/EscalationsPage'), 'EscalationsPage')
const BookingsPage = page(() => import('./pages/profile/BookingsPage'), 'BookingsPage')
const FollowUpsPage = page(() => import('./pages/profile/FollowUpsPage'), 'FollowUpsPage')

// Three separate surfaces (ADR-0015), each with its own entry point and login:
//   /         the public landing page, for visitors
//   /app      the operator dashboard, for business owners (login at /login)
//   /admin    the admin console, for the AgentIQ team (login at /admin/login)
export function AppRoutes() {
  return (
    <Suspense fallback={<Loading label={t('common.loadingPage')} className="p-6" />}>
      <Routes>
        <Route index element={<LandingPage />} />

        <Route path="login" element={<LoginPage />} />
        <Route path="app" element={<AppShell />}>
          <Route index element={<ProfilesPage />} />
          <Route path="profiles/new" element={<NewProfilePage />} />
          <Route path="profiles/:profileId" element={<ProfileLayout />}>
            <Route index element={<OverviewPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="knowledge" element={<KnowledgePage />} />
            <Route path="channels" element={<ChannelsPage />} />
            <Route path="console" element={<ConsolePage />} />
            <Route path="conversations" element={<ConversationsPage />} />
            <Route path="conversations/:sessionId" element={<ConversationDetailPage />} />
            <Route path="escalations" element={<EscalationsPage />} />
            <Route path="bookings" element={<BookingsPage />} />
            <Route path="follow-ups" element={<FollowUpsPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route path="admin" element={<AdminRoot />}>
          <Route path="login" element={<AdminLoginPage />} />
          <Route element={<AdminShell />}>
            <Route index element={<AdminOverviewPage />} />
            <Route path="businesses" element={<AdminBusinessesPage />} />
            <Route path="businesses/:businessId" element={<AdminBusinessPage />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>
        </Route>

        {/* Links to the dashboard from before the split (bookmarks, old docs). */}
        <Route path="profiles/*" element={<LegacyProfileRedirect />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}

/** The admin login lives only under /admin, so operator pages never check it. */
function AdminRoot() {
  return (
    <AdminAuthProvider>
      <Outlet />
    </AdminAuthProvider>
  )
}

function LegacyProfileRedirect() {
  const rest = useParams()['*'] ?? ''
  return <Navigate to={`/app/profiles/${rest}`} replace />
}
