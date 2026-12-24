import { Suspense } from 'react'
import { Outlet, useParams } from 'react-router'

import { ApiError } from '../../api/client'
import { useProfileQuery } from '../../api/profiles'
import { ErrorState, Loading } from '../../components/ui'
import { t } from '../../i18n'
import { MissingBusiness } from './MissingBusiness'

/** Loads the open business once, for every page inside it. */
export function ProfileLayout() {
  const { profileId = '' } = useParams()
  const profile = useProfileQuery(profileId)

  if (profile.isPending) return <Loading />
  if (profile.isError) {
    // Another business's address looks exactly like a missing one (NFR03-02).
    if (profile.error instanceof ApiError && profile.error.status === 404) return <MissingBusiness />
    return <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />
  }
  return (
    <Suspense fallback={<Loading label={t('common.loadingPage')} />}>
      <Outlet context={profile.data} />
    </Suspense>
  )
}
