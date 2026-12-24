import { Plus, Store } from 'lucide-react'
import { Navigate, useSearchParams } from 'react-router'

import { useAnalyticsQuery, useProfilesQuery, type ProfileSummary } from '../../api/profiles'
import { Badge, ButtonLink, Card, EmptyState, ErrorState, Loading, PageHeader } from '../../components/ui'
import { t, tn } from '../../i18n'
import { formatNumber } from '../../lib/format'
import { at } from '../../lib/nav'

/** The businesses of this account. Most owners have one, so after logging in it opens by
 *  itself; `?all` (the switcher in the menu) always shows the list. */
export function BusinessesPage() {
  const profiles = useProfilesQuery()
  const [params] = useSearchParams()
  if (profiles.data?.length === 1 && !params.has('all')) return <Navigate to={at(profiles.data[0].id)} replace />

  const add = (
    <ButtonLink to="/app/profiles/new" icon={<Plus aria-hidden className="size-4" />}>
      {t('businesses.add')}
    </ButtonLink>
  )
  return (
    <>
      <PageHeader title={t('businesses.title')} description={t('businesses.detail')} actions={!!profiles.data?.length && add} />
      {profiles.isPending && <Loading rows={4} />}
      {profiles.isError && <ErrorState error={profiles.error} onRetry={() => void profiles.refetch()} />}
      {profiles.data?.length === 0 && (
        <Card flush>
          <EmptyState icon={<Store aria-hidden />} title={t('businesses.none')} action={add}>
            {t('businesses.noneDetail')}
          </EmptyState>
        </Card>
      )}
      <ul className="grid gap-5 lg:grid-cols-2">
        {profiles.data?.map((profile) => (
          <li key={profile.id}>
            <BusinessCard profile={profile} />
          </li>
        ))}
      </ul>
    </>
  )
}

function BusinessCard({ profile }: { profile: ProfileSummary }) {
  const week = useAnalyticsQuery(profile.id, 7)
  const waiting = week.data?.escalations.open ?? 0
  const figures = [
    { label: t('businesses.conversations'), value: week.data?.conversations.total ?? 0 },
    { label: t('businesses.bookings'), value: week.data?.bookings.total ?? 0 },
    { label: t('businesses.needYou'), value: waiting },
  ]
  return (
    <Card className="h-full">
      <div className="space-y-[18px]">
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="min-w-0">
            <h2 className="text-2xl break-words">{profile.name}</h2>
            <p className="text-ink-2">{t(`businesses.kind.${profile.domain}`)}</p>
          </div>
          {week.data && <Badge tone={waiting ? 'warn' : 'good'}>{waiting ? tn('businesses.waiting', waiting) : t('businesses.nobody')}</Badge>}
        </div>
        <dl className="flex gap-3">
          {figures.map((figure) => (
            <div key={figure.label} className="flex flex-1 flex-col-reverse justify-end">
              <dt className="text-[13.5px] text-ink-2">{figure.label}</dt>
              <dd className="font-display text-[32px] leading-tight font-bold">{week.data ? formatNumber(figure.value) : '…'}</dd>
            </div>
          ))}
        </dl>
        <ButtonLink to={at(profile.id)} aria-label={`${t('common.open')} ${profile.name}`}>
          {t('common.open')}
        </ButtonLink>
      </div>
    </Card>
  )
}
