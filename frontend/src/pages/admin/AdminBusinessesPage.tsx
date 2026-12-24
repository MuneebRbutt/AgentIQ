import { Building2, Plus } from 'lucide-react'
import { useState } from 'react'

import { useAdminBusinessesQuery } from '../../api/admin'
import { Badge, ButtonLink, Card, CardLink, EmptyState, ErrorState, Input, Loading, PageHeader, Segmented, TD, Table, cx } from '../../components/ui'
import { t, tn } from '../../i18n'
import { formatNumber } from '../../lib/format'
import { readiness, readinessTone, readinessWord } from '../../lib/platform'
import { inBusiness } from './business-context'

type Show = 'all' | 'setup'
const FILTERS: { value: Show; label: string }[] = [
  { value: 'all', label: t('common.all') },
  { value: 'setup', label: t('admin.businesses.needsSetup') },
]
const words = 'admin.businesses' as const

/** Every business on the platform, and whether its customers can reach it (ADR-0015). */
export function AdminBusinessesPage() {
  const businesses = useAdminBusinessesQuery()
  const [find, setFind] = useState('')
  const [show, setShow] = useState<Show>('all')
  const wanted = find.trim().toLowerCase()
  const rows = (businesses.data ?? []).filter((business) => business.name.toLowerCase().includes(wanted) && (show === 'all' || readiness(business) !== 'ready'))
  const add = (
    <ButtonLink to="/admin/businesses/new" icon={<Plus aria-hidden className="size-4" />}>
      {t(`${words}.add`)}
    </ButtonLink>
  )

  return (
    <>
      <PageHeader title={t(`${words}.title`)} description={t(`${words}.detail`)} actions={!!businesses.data?.length && add} />
      {businesses.isPending && <Loading rows={5} />}
      {businesses.isError && <ErrorState error={businesses.error} onRetry={() => void businesses.refetch()} />}
      {businesses.data?.length === 0 && (
        <Card flush>
          <EmptyState icon={<Building2 aria-hidden />} title={t(`${words}.none`)} action={add}>
            {t(`${words}.noneDetail`)}
          </EmptyState>
        </Card>
      )}
      {!!businesses.data?.length && (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3">
            <div className="w-full sm:w-72">
              <Input type="search" aria-label={t(`${words}.find`)} placeholder={t(`${words}.find`)} value={find} onChange={(event) => setFind(event.target.value)} />
            </div>
            <Segmented label={t(`${words}.show`)} value={show} options={FILTERS} onChange={setShow} />
            <span role="status" className="text-sm text-ink-3">
              {tn(`${words}.count`, rows.length)}
            </span>
          </div>
          {rows.length === 0 ? (
            <Card flush>
              <EmptyState icon={<Building2 aria-hidden />} title={t(`${words}.noMatch`)}>
                {t(`${words}.noMatchDetail`)}
              </EmptyState>
            </Card>
          ) : (
            <Table label={t(`${words}.title`)} head={[t(`${words}.business`), t(`${words}.assistants`), t(`${words}.numbers`), t(`${words}.addresses`), t(`${words}.staff`), t(`${words}.setup`), t(`${words}.action`)]}>
              {rows.map((business) => {
                const state = readiness(business)
                return (
                  <tr key={business.id}>
                    <th scope="row" className={cx(TD, 'min-w-44 text-start font-bold')}>
                      {business.name}
                    </th>
                    <td className={TD}>{formatNumber(business.profiles)}</td>
                    <td className={TD}>{formatNumber(business.phone_numbers)}</td>
                    <td className={TD}>{formatNumber(business.email_addresses)}</td>
                    <td className={TD}>{formatNumber(business.operators)}</td>
                    <td className={TD}>
                      <Badge tone={readinessTone(state)}>{readinessWord(state)}</Badge>
                    </td>
                    <td className={TD}>
                      <CardLink to={inBusiness(business.id)} label={t('admin.manageName', { name: business.name })}>
                        {t('admin.manage')}
                      </CardLink>
                    </td>
                  </tr>
                )
              })}
            </Table>
          )}
        </>
      )}
    </>
  )
}
