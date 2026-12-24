import { lazy, Suspense } from 'react'
import type { ComponentType } from 'react'
import { Navigate, Outlet, Route, Routes, useParams } from 'react-router'

import { AdminAuthProvider } from './api/admin-auth'
import { AdminShell } from './components/shell/AdminShell'
import { AppShell } from './components/shell/AppShell'
import { Loading } from './components/ui'
import { t } from './i18n'
import { LoginPage } from './pages/public/LoginPage'
import { NotFoundPage } from './pages/public/NotFoundPage'

// Each screen is its own chunk, loaded when first opened (route-level code splitting).
function page<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
  return lazy(async () => ({ default: (await load())[name] }))
}

const LandingPage = page(() => import('./pages/public/LandingPage'), 'LandingPage')
const DemoRequestPage = page(() => import('./pages/public/DemoRequestPage'), 'DemoRequestPage')
const AdminLoginPage = page(() => import('./pages/public/AdminLoginPage'), 'AdminLoginPage')

const BusinessesPage = page(() => import('./pages/owner/BusinessesPage'), 'BusinessesPage')
const NewBusinessPage = page(() => import('./pages/owner/NewBusinessPage'), 'NewBusinessPage')
const ProfileLayout = page(() => import('./pages/owner/ProfileLayout'), 'ProfileLayout')
const HomePage = page(() => import('./pages/owner/HomePage'), 'HomePage')
const ConversationsPage = page(() => import('./pages/owner/ConversationsPage'), 'ConversationsPage')
const BookingsPage = page(() => import('./pages/owner/BookingsPage'), 'BookingsPage')
const NewBookingPage = page(() => import('./pages/owner/NewBookingPage'), 'NewBookingPage')
const BookingPage = page(() => import('./pages/owner/BookingPage'), 'BookingPage')
const FollowUpsPage = page(() => import('./pages/owner/FollowUpsPage'), 'FollowUpsPage')
const SearchPage = page(() => import('./pages/owner/SearchPage'), 'SearchPage')

// Three separate surfaces (ADR-0015), each with its own entry point and login:
//   /         the public pages, for visitors
//   /app      the owner dashboard, for businesses (login at /login)
//   /admin    the admin console, for the AgentIQ team (login at /admin/login)
export function AppRoutes() {
  return (
    <Suspense fallback={<Loading label={t('common.loadingPage')} className="p-6" />}>
      <Routes>
        <Route index element={<LandingPage />} />
        <Route path="demo" element={<DemoRequestPage />} />
        <Route path="login" element={<LoginPage />} />

        <Route path="app" element={<AppShell />}>
          <Route index element={<BusinessesPage />} />
          <Route path="profiles/new" element={<NewBusinessPage />} />
          <Route path="profiles/:profileId" element={<ProfileLayout />}>
            <Route index element={<HomePage />} />
            <Route path="conversations" element={<ConversationsPage />} />
            <Route path="conversations/:sessionId" element={<ConversationsPage />} />
            <Route path="bookings" element={<BookingsPage />} />
            <Route path="bookings/new" element={<NewBookingPage />} />
            <Route path="bookings/:bookingId" element={<BookingPage />} />
            <Route path="follow-ups" element={<FollowUpsPage />} />
            <Route path="search" element={<SearchPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route path="admin" element={<AdminRoot />}>
          <Route path="login" element={<AdminLoginPage />} />
          <Route element={<AdminShell />}>
            <Route index element={<p>Overview</p>} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>
        </Route>

        {/* Links to the dashboard from before the split (bookmarks, old docs). */}
        <Route path="profiles/*" element={<LegacyProfileRedirect />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}

/** The admin login lives only under /admin, so owner pages never check it. */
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
