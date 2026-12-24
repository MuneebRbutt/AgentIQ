import { Building2, House, Mail } from 'lucide-react'
import { Navigate, useLocation } from 'react-router'

import { useAdminAuth } from '../../api/admin-auth-context'
import { useOverviewQuery } from '../../api/admin'
import { t } from '../../i18n'
import { CheckingLogin } from './CheckingLogin'
import { Shell } from './Shell'

/** The admin console, for the AgentIQ team (ADR-0015). */
export function AdminShell() {
  const { admin, checking, logout } = useAdminAuth()
  const location = useLocation()
  const overview = useOverviewQuery(admin !== null)

  if (checking) return <CheckingLogin />
  if (!admin) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />

  return (
    <Shell
      home="/admin"
      who={
        <div className="rounded-xl border border-line bg-surface px-3 py-2.5">
          <p className="text-sm font-semibold">{t('admin.console')}</p>
          <p className="text-[12.5px] text-ink-3">{t('admin.teamOnly')}</p>
        </div>
      }
      items={[
        { to: '/admin', end: true, label: t('admin.nav.overview'), icon: <House aria-hidden /> },
        { to: '/admin/businesses', label: t('admin.nav.businesses'), icon: <Building2 aria-hidden /> },
        { to: '/admin/demo-requests', label: t('admin.nav.demos'), icon: <Mail aria-hidden />, waiting: overview.data?.counts.new_demo_requests },
      ]}
      account={admin.full_name}
      onSignOut={() => void logout()}
    />
  )
}
