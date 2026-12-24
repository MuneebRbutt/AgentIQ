import { Suspense } from 'react'
import { Outlet, useParams } from 'react-router'

import { isMissing, useProfileQuery } from '../../api/profiles'
import { ErrorState, Loading } from '../../components/ui'
import { t } from '../../i18n'
import { MissingBusiness } from './MissingBusiness'

/** Loads the open business once, for every page inside it. */
export function ProfileLayout() {
  const { profileId = '' } = useParams()
  const profile = useProfileQuery(profileId)

  if (profile.isPending) return <Loading />
  if (profile.isError) {
    if (isMissing(profile.error)) return <MissingBusiness />
    return <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />
  }
  return (
    <Suspense fallback={<Loading label={t('common.loadingPage')} />}>
      <Outlet context={profile.data} />
    </Suspense>
  )
}
