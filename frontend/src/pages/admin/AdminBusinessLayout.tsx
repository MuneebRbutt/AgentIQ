import { Store } from 'lucide-react'
import { Outlet, useParams } from 'react-router'

import { useAdminBusinessQuery } from '../../api/admin'
import { ApiError } from '../../api/client'
import { ButtonLink, Card, EmptyState, ErrorState, Loading } from '../../components/ui'
import { t } from '../../i18n'

/** Loads one business for its page and the pages inside it. */
export function AdminBusinessLayout() {
  const { businessId = '' } = useParams()
  const business = useAdminBusinessQuery(businessId)

  if (business.isPending) return <Loading rows={5} />
  if (business.isError) {
    // An address that never was an ID is answered with 422.
    if (business.error instanceof ApiError && [404, 422].includes(business.error.status)) {
      return (
        <Card flush>
          <EmptyState icon={<Store aria-hidden />} title={t('admin.one.missing')} action={<ButtonLink to="/admin/businesses">{t('admin.nav.businesses')}</ButtonLink>}>
            {t('notFound.detail')}
          </EmptyState>
        </Card>
      )
    }
    return <ErrorState error={business.error} onRetry={() => void business.refetch()} />
  }
  return <Outlet context={business.data} />
}
