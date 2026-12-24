import { MessageCircleMore } from 'lucide-react'
import { Suspense } from 'react'
import { Outlet, useMatch, useParams } from 'react-router'

import { useProfileQuery } from '../../api/profiles'
import { DomainIcon } from '../../components/DomainIcon'
import { ButtonLink, ErrorState, Loading, Skeleton } from '../../components/ui'
import { formatRelative, humanize } from '../../lib/format'

/** One profile: its name and type, then the open page (chosen in the sidebar). */
export function ProfileLayout() {
  const { profileId = '' } = useParams()
  const profile = useProfileQuery(profileId)
  const onConsole = useMatch('/app/profiles/:profileId/console')

  if (profile.isPending) {
    return (
      <div role="status" className="mb-8 flex items-center gap-4">
        <span className="sr-only">Loading the profile…</span>
        <Skeleton className="size-12 rounded-xl" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-56" />
          <Skeleton className="h-4 w-36" />
        </div>
      </div>
    )
  }
  if (profile.isError) return <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center gap-4">
        <DomainIcon domain={profile.data.domain} size="lg" />
        <div className="min-w-[12rem] flex-1">
          <h1 className="truncate text-2xl font-semibold tracking-[-0.02em] text-ink">{profile.data.name}</h1>
          <p className="mt-0.5 text-[13px] text-ink-3">
            {humanize(profile.data.domain)} profile, version {profile.data.version}, saved {formatRelative(profile.data.updated_at)}
          </p>
        </div>
        {!onConsole && (
          <ButtonLink to={`/app/profiles/${profile.data.id}/console`} variant="secondary" icon={<MessageCircleMore aria-hidden className="size-4" />}>
            Try the assistant
          </ButtonLink>
        )}
      </div>
      <Suspense fallback={<Loading label="Loading the page…" />}>
        <Outlet context={profile.data} />
      </Suspense>
    </>
  )
}
