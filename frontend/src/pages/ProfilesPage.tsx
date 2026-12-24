import { ArrowUpRight, Building2, Plus, Search } from 'lucide-react'
import { useQueries } from '@tanstack/react-query'
import { useDeferredValue, useState } from 'react'
import { Link } from 'react-router'

import { useAuth } from '../api/auth-context'
import { api, unwrap } from '../api/client'
import { useAnalyticsQuery, useProfilesQuery, type ProfileSummary } from '../api/profiles'
import { DomainIcon } from '../components/DomainIcon'
import { ButtonLink, EmptyState, ErrorState, Input, PageHeader, Skeleton, StatusPill } from '../components/ui'
import { formatNumber, formatRelative, humanize } from '../lib/format'
import { useCountUp } from '../lib/useCountUp'

/** Every business line the operator runs, each with how it did this week. */
export function ProfilesPage() {
  const profiles = useProfilesQuery()
  const [search, setSearch] = useState('')
  const query = useDeferredValue(search.trim().toLowerCase())
  const { operator } = useAuth()
  const shown = (profiles.data ?? []).filter((profile) => !query || `${profile.name} ${profile.domain}`.toLowerCase().includes(query))

  return (
    <>
      <PageHeader
        level={1}
        title="Business profiles"
        description={`${operator ? `Welcome back, ${operator.full_name.split(' ')[0]}. ` : ''}Each profile is one business line your assistant answers for: its services, rules and knowledge.`}
        actions={
          <ButtonLink to="/app/profiles/new" icon={<Plus aria-hidden className="size-4" />}>
            New profile
          </ButtonLink>
        }
      />
      {profiles.isError && <ErrorState error={profiles.error} onRetry={() => void profiles.refetch()} />}
      {profiles.isPending && (
        <div role="status" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <span className="sr-only">Loading profiles…</span>
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-48 rounded-xl" />
          ))}
        </div>
      )}
      {profiles.data?.length === 0 && (
        <div className="rounded-xl border border-dashed border-line-strong bg-surface">
          <EmptyState
            icon={<Building2 />}
            title="Set up your first business"
            action={
              <ButtonLink to="/app/profiles/new" icon={<Plus aria-hidden className="size-4" />}>
                New profile
              </ButtonLink>
            }
          >
            Start from a hotel, restaurant or clinic example and change what&apos;s different, or fill in a blank profile.
          </EmptyState>
        </div>
      )}
      {profiles.data && profiles.data.length > 0 && (
        <>
          <WeekSummary profiles={profiles.data} />
          {profiles.data.length > 6 && (
            <div className="relative mb-4 max-w-xs">
              <Search aria-hidden className="pointer-events-none absolute top-1/2 inset-s-3 size-4 -translate-y-1/2 text-ink-3" />
              <Input aria-label="Search profiles" placeholder="Search profiles" value={search} onChange={(e) => setSearch(e.target.value)} className="ps-9" />
            </div>
          )}
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((profile, index) => (
              <li key={profile.id} className="animate-rise" style={{ animationDelay: `${index * 50}ms` }}>
                <ProfileCard profile={profile} />
              </li>
            ))}
            <li>
              <Link
                to="/app/profiles/new"
                className="flex h-full min-h-48 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong text-[13px] font-medium text-ink-3 transition-colors hover:border-brand hover:bg-brand-soft/40 hover:text-brand-ink dark:hover:text-brand"
              >
                <Plus aria-hidden className="size-5" />
                Add another business line
              </Link>
            </li>
          </ul>
          {shown.length === 0 && <p className="mt-4 text-[13px] text-ink-3">No profile matches “{search}”.</p>}
        </>
      )}
    </>
  )
}

function ProfileCard({ profile }: { profile: ProfileSummary }) {
  // This week at a glance. One small request per profile: the API has no summary list.
  const week = useAnalyticsQuery(profile.id, 7)
  const openEscalations = week.data?.escalations.open ?? 0
  return (
    <Link
      to={`/app/profiles/${profile.id}`}
      className="group flex h-full flex-col rounded-xl border border-line bg-surface p-5 shadow-card transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-pop"
    >
      <div className="flex items-start gap-3">
        <DomainIcon domain={profile.domain} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold text-ink">{profile.name}</p>
          <p className="text-xs text-ink-3">
            {humanize(profile.domain)}, version {profile.version}
          </p>
        </div>
        <ArrowUpRight aria-hidden className="size-4 text-ink-3 opacity-0 transition-opacity group-hover:opacity-100" />
      </div>
      <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4">
        <Stat label="Conversations" value={week.data?.conversations.total} loading={week.isPending} />
        <Stat label="Bookings" value={week.data?.bookings.confirmed} loading={week.isPending} />
        <Stat label="Hand-offs" value={week.data?.conversations.handed_off} loading={week.isPending} />
      </dl>
      <div className="mt-4 flex items-center justify-between gap-2 text-xs text-ink-3">
        {week.isError ? (
          <span>Weekly figures unavailable</span>
        ) : week.isPending ? (
          <Skeleton className="h-5 w-24 rounded-full" />
        ) : openEscalations > 0 ? (
          <StatusPill status="handed_off" label={`${openEscalations} waiting for a call-back`} />
        ) : (
          <StatusPill status="ok" label="Nothing waiting" />
        )}
        <span>Saved {formatRelative(profile.updated_at)}</span>
      </div>
    </Link>
  )
}

function Stat({ label, value, loading }: { label: string; value: number | undefined; loading: boolean }) {
  return (
    <div>
      <dt className="text-xs text-ink-3">{label}</dt>
      <dd className="mt-0.5 text-lg font-semibold text-ink tabular-nums">{loading ? <Skeleton className="mt-1 h-5 w-8" /> : formatNumber(value ?? null)}</dd>
    </div>
  )
}

/** The last seven days across every profile, from the same requests the cards make. */
function WeekSummary({ profiles }: { profiles: ProfileSummary[] }) {
  const weeks = useQueries({
    queries: profiles.map((profile) => ({
      queryKey: ['analytics', profile.id, 7],
      queryFn: () => unwrap(api.GET('/api/v1/profiles/{profile_id}/analytics', { params: { path: { profile_id: profile.id }, query: { days: 7 } } })),
    })),
  })
  const ready = weeks.filter((week) => week.data)
  const sum = (pick: (data: NonNullable<(typeof weeks)[number]['data']>) => number | undefined) => ready.reduce((acc, week) => acc + (pick(week.data!) ?? 0), 0)
  const waiting = ready.filter((week) => (week.data!.escalations.open ?? 0) > 0)
  if (ready.length === 0) return null
  return (
    <section aria-label="This week across your profiles" className="mb-6 flex animate-rise flex-wrap items-center gap-x-10 gap-y-4 rounded-xl border border-line bg-surface px-5 py-4 shadow-card">
      <p className="text-[13px] font-medium text-ink-2">Last 7 days, all profiles</p>
      <Figure label="conversations" value={sum((data) => data.conversations.total)} />
      <Figure label="bookings" value={sum((data) => data.bookings.confirmed)} />
      <Figure label="customer messages" value={sum((data) => data.customer_messages)} />
      <span className="ms-auto">
        {waiting.length > 0 ? (
          <StatusPill status="handed_off" label={`${formatNumber(sum((data) => data.escalations.open))} waiting for a call-back in ${waiting.length} profile${waiting.length === 1 ? '' : 's'}`} />
        ) : (
          <StatusPill status="ok" label="Nobody waiting for a call-back" />
        )}
      </span>
    </section>
  )
}

function Figure({ label, value }: { label: string; value: number }) {
  const shown = useCountUp(value)
  return (
    <p className="flex items-baseline gap-1.5">
      <span className="text-xl font-semibold tracking-[-0.02em] text-ink tabular-nums">{formatNumber(Math.round(shown))}</span>
      <span className="text-[13px] text-ink-3">{label}</span>
    </p>
  )
}
