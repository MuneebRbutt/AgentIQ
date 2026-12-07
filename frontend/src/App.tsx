import { lazy, Suspense } from 'react'
import type { ComponentType } from 'react'
import { Route, Routes } from 'react-router'

import { AppShell } from './components/shell/AppShell'
import { Loading } from './components/ui'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'

// Each screen is its own chunk, loaded when first opened (route-level code splitting).
function page<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
  return lazy(async () => ({ default: (await load())[name] }))
}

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

// The operator dashboard (FR-08). Everything but the login page needs a session.
export function AppRoutes() {
  return (
    <Suspense fallback={<Loading label="Loading the page…" className="p-6" />}>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route element={<AppShell />}>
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
      </Routes>
    </Suspense>
  )
}
