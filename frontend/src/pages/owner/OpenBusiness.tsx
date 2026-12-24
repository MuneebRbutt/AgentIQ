import { Store } from 'lucide-react'
import { Navigate, useLocation } from 'react-router'

import { useProfilesQuery } from '../../api/profiles'
import { Card, EmptyState, ErrorState, Loading } from '../../components/ui'
import { t } from '../../i18n'
import { at } from '../../lib/nav'

/** Where a login leads: straight into the one business of the account (ADR-0019), on the page
 *  that was asked for before logging in. Somebody else may have asked for it on this computer,
 *  so a page of another business is not followed. */
export function OpenBusiness() {
  const from = (useLocation().state as { from?: string } | null)?.from
  const profiles = useProfilesQuery()
  if (profiles.isPending) return <Loading />
  if (profiles.isError) return <ErrorState error={profiles.error} onRetry={() => void profiles.refetch()} />
  if (profiles.data.length > 0) {
    const asked = from && profiles.data.some((profile) => `${from}/`.startsWith(`${at(profile.id)}/`))
    return <Navigate to={asked ? from : at(profiles.data[0].id)} replace />
  }
  return (
    <Card flush>
      <EmptyState icon={<Store aria-hidden />} title={t('businesses.notReady')}>
        {t('businesses.notReadyDetail')}
      </EmptyState>
    </Card>
  )
}
