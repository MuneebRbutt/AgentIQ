import { lazy, Suspense } from 'react'
import type { ComponentType } from 'react'
import { Navigate, Outlet, Route, Routes, useParams } from 'react-router'

import { AdminAuthProvider } from './api/admin-auth'
import { AdminShell } from './components/shell/AdminShell'
import { AppShell } from './components/shell/AppShell'
import { MissingPage } from './components/shell/MissingPage'
import { Loading } from './components/ui'
import { t } from './i18n'
import type { SetupPageId } from './lib/setup'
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
const SETUP: Record<SetupPageId, ComponentType> = {
  business: page(() => import('./pages/owner/setup/BusinessPage'), 'BusinessPage'),
  services: page(() => import('./pages/owner/setup/ServicesPage'), 'ServicesPage'),
  hours: page(() => import('./pages/owner/setup/HoursPage'), 'HoursPage'),
  bookable: page(() => import('./pages/owner/setup/BookablePage'), 'BookablePage'),
  rules: page(() => import('./pages/owner/setup/RulesPage'), 'RulesPage'),
  questions: page(() => import('./pages/owner/setup/QuestionsPage'), 'QuestionsPage'),
  documents: page(() => import('./pages/owner/setup/DocumentsPage'), 'DocumentsPage'),
  voice: page(() => import('./pages/owner/setup/VoicePage'), 'VoicePage'),
  alerts: page(() => import('./pages/owner/setup/AlertsPage'), 'AlertsPage'),
  messages: page(() => import('./pages/owner/setup/MessagesPage'), 'MessagesPage'),
  channels: page(() => import('./pages/owner/setup/ChannelsPage'), 'ChannelsPage'),
  try: page(() => import('./pages/owner/setup/TryPage'), 'TryPage'),
}
const AdminOverviewPage = page(() => import('./pages/admin/AdminOverviewPage'), 'AdminOverviewPage')
const AdminBusinessesPage = page(() => import('./pages/admin/AdminBusinessesPage'), 'AdminBusinessesPage')
const AdminNewBusinessPage = page(() => import('./pages/admin/AdminNewBusinessPage'), 'AdminNewBusinessPage')
const AdminBusinessLayout = page(() => import('./pages/admin/AdminBusinessLayout'), 'AdminBusinessLayout')
const AdminBusinessPage = page(() => import('./pages/admin/AdminBusinessPage'), 'AdminBusinessPage')
const AdminChannelsPage = page(() => import('./pages/admin/AdminChannelsPage'), 'AdminChannelsPage')
const AdminStaffPage = page(() => import('./pages/admin/AdminStaffPage'), 'AdminStaffPage')
const AdminDemosPage = page(() => import('./pages/admin/AdminDemosPage'), 'AdminDemosPage')

// Addresses from before the setup had pages of its own (bookmarks, messages, old docs).
const MOVED = { settings: 'setup/business', knowledge: 'setup/documents', channels: 'setup/channels', console: 'setup/try', escalations: 'conversations?show=waiting' }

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
            <Route path="setup" element={<Navigate to="business" replace />} />
            {Object.entries(SETUP).map(([path, Page]) => (
              <Route key={path} path={`setup/${path}`} element={<Page />} />
            ))}
            {Object.entries(MOVED).map(([from, to]) => (
              <Route key={from} path={from} element={<Navigate to={`../${to}`} replace />} />
            ))}
            <Route path="*" element={<MissingPage home="/app" />} />
          </Route>
          <Route path="*" element={<MissingPage home="/app" />} />
        </Route>

        <Route path="admin" element={<AdminRoot />}>
          <Route path="login" element={<AdminLoginPage />} />
          <Route element={<AdminShell />}>
            <Route index element={<AdminOverviewPage />} />
            <Route path="businesses" element={<AdminBusinessesPage />} />
            <Route path="businesses/new" element={<AdminNewBusinessPage />} />
            <Route path="businesses/:businessId" element={<AdminBusinessLayout />}>
              <Route index element={<AdminBusinessPage />} />
              <Route path="channels/:profileId" element={<AdminChannelsPage />} />
              <Route path="staff" element={<AdminStaffPage />} />
            </Route>
            <Route path="demo-requests" element={<AdminDemosPage />} />
            <Route path="*" element={<MissingPage home="/admin" />} />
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
