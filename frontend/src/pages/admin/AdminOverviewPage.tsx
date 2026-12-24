import { useQuery } from '@tanstack/react-query'
import { CircleAlert, CircleCheck } from 'lucide-react'

import { adminApi } from '../../api/admin-client'
import { unwrap } from '../../api/client'
import { Card, ErrorState, Loading, PageHeader } from '../../components/ui'
import { formatNumber } from '../../lib/format'
import { useCountUp } from '../../lib/useCountUp'

const COUNTS: { key: CountKey; label: string }[] = [
  { key: 'businesses', label: 'Businesses' },
  { key: 'profiles', label: 'Business profiles' },
  { key: 'operators', label: 'Operator accounts' },
  { key: 'phone_numbers', label: 'Phone numbers' },
  { key: 'email_addresses', label: 'Email addresses' },
  { key: 'conversations_last_7_days', label: 'Conversations, last 7 days' },
  { key: 'open_escalations', label: 'Open escalations' },
  { key: 'failed_follow_ups', label: 'Failed follow-ups' },
  { key: 'new_demo_requests', label: 'New demo requests' },
]
type CountKey =
  | 'businesses'
  | 'profiles'
  | 'operators'
  | 'phone_numbers'
  | 'email_addresses'
  | 'conversations_last_7_days'
  | 'open_escalations'
  | 'failed_follow_ups'
  | 'new_demo_requests'

/** Platform health at a glance: usage counts and which shared services are set up. */
export function AdminOverviewPage() {
  const overview = useQuery({ queryKey: ['admin', 'overview'], queryFn: () => unwrap(adminApi.GET('/api/v1/admin/overview')) })

  return (
    <>
      <PageHeader level={1} title="Platform overview" description="Every business on AgentIQ, and the shared services the assistants depend on." />
      {overview.isPending && <Loading rows={3} />}
      {overview.error != null && <ErrorState error={overview.error} onRetry={() => void overview.refetch()} />}
      {overview.data && (
        <div className="space-y-6">
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {COUNTS.map(({ key, label }, index) => (
              <AdminKpi key={key} label={label} value={overview.data.counts[key]} index={index} />
            ))}
          </dl>
          <Card title="Shared services" description={`Environment: ${overview.data.environment}. Keys are set in the server's .env and never shown here.`} flush>
            <ul className="divide-y divide-line">
              {overview.data.services.map((service) => (
                <li key={service.key} className="flex items-center gap-3 px-5 py-3">
                  {service.configured ? (
                    <CircleCheck aria-label="Set up" className="size-4 text-good" />
                  ) : (
                    <CircleAlert aria-label="Not set up" className="size-4 text-warn" />
                  )}
                  <span className="w-56 text-[13px] font-medium text-ink">{service.name}</span>
                  <span className="min-w-0 truncate text-[13px] text-ink-3">{service.detail}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </>
  )
}

function AdminKpi({ label, value, index }: { label: string; value: number; index: number }) {
  const shown = useCountUp(value)
  return (
    <div style={{ animationDelay: `${index * 40}ms` }} className="animate-rise rounded-xl border border-line bg-surface px-4 py-3.5 shadow-card transition-[border-color,box-shadow] hover:border-line-strong hover:shadow-pop">
      <dt className="text-xs text-ink-3">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tracking-[-0.02em] text-ink tabular-nums">{formatNumber(Math.round(shown))}</dd>
    </div>
  )
}
