import { useQuery } from '@tanstack/react-query'
import { Mail, Phone } from 'lucide-react'
import type { ReactNode } from 'react'

import { api, unwrap } from '../../api/client'
import { Badge, Card, CopyField, EmptyState, ErrorState, Loading, PageHeader } from '../../components/ui'
import { formatRelative } from '../../lib/format'
import { useProfile } from './useProfile'

/** How customers reach this profile's assistant, read-only (FR-02, ADR-0015). The AgentIQ
 * team assigns numbers and addresses in the admin console; owners never see Twilio,
 * webhooks or mailbox settings. */
export function ChannelsPage() {
  const profile = useProfile()
  const channels = useQuery({
    queryKey: ['channels', profile.id],
    queryFn: () => unwrap(api.GET('/api/v1/profiles/{profile_id}/channels', { params: { path: { profile_id: profile.id } } })),
  })

  return (
    <>
      <PageHeader
        title="Calls, SMS & email"
        description="Share these with your customers. The assistant answers every call, text message and email sent to them."
      />
      {channels.isPending && <Loading rows={2} />}
      {channels.error != null && <ErrorState error={channels.error} onRetry={() => void channels.refetch()} />}
      {channels.data && (
        <div className="grid gap-5 xl:grid-cols-2">
          <ChannelCard
            title="Phone number"
            description="For calls and text messages."
            icon={<Phone />}
            live={channels.data.calls_enabled}
            empty="No number yet. The AgentIQ team assigns one when your business is set up."
            items={channels.data.phone_numbers.map((n) => ({ id: n.id, value: n.number, created_at: n.created_at }))}
          />
          <ChannelCard
            title="Email address"
            description="Customers' emails are answered in the same thread."
            icon={<Mail />}
            live={channels.data.email_enabled}
            empty="No email address yet. Ask the AgentIQ team if you want customers to email the assistant."
            items={channels.data.email_addresses.map((a) => ({ id: a.id, value: a.address, created_at: a.created_at }))}
          />
        </div>
      )}
      <p className="mt-5 text-[13px] text-ink-3">Need another number or address, or want one removed? Contact the AgentIQ team.</p>
    </>
  )
}

type Item = { id: string; value: string; created_at: string }

function ChannelCard({
  title,
  description,
  icon,
  live,
  empty,
  items,
}: {
  title: string
  description: string
  icon: ReactNode
  live: boolean
  empty: string
  items: Item[]
}) {
  return (
    <Card title={title} description={description}>
      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line-strong">
          <EmptyState compact icon={icon} title={empty} />
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id}>
              <CopyField label={`Connected ${formatRelative(item.created_at)}`} value={item.value} />
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4">
        {live ? (
          <Badge
            tone="good"
            icon={
              <span aria-hidden className="relative flex size-2">
                <span className="animate-pulse-ring absolute inset-0 rounded-full bg-good" />
                <span className="relative size-2 rounded-full bg-good" />
              </span>
            }
          >
            Answering now
          </Badge>
        ) : (
          <Badge tone="warn">Being set up by the AgentIQ team</Badge>
        )}
      </div>
    </Card>
  )
}
