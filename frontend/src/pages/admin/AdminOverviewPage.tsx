import { useAdminBusinessesQuery, useOverviewQuery, type AdminBusiness, type ServiceStatus } from '../../api/admin'
import { ButtonLink, Badge, Card, ErrorState, Loading, PageHeader, Row, Stat } from '../../components/ui'
import { lookup, t, tn } from '../../i18n'
import { formatNumber } from '../../lib/format'
import { readiness, servicesOf } from '../../lib/platform'
import { inBusiness } from './business-context'
import { Network } from './Network'

/** The whole platform at a glance: what is connected, how much it is used, and what
 *  somebody on the team has to do (ADR-0015). */
export function AdminOverviewPage() {
  const overview = useOverviewQuery()
  const businesses = useAdminBusinessesQuery()
  const failed = overview.isError ? overview : businesses.isError ? businesses : null

  return (
    <>
      <PageHeader title={t('admin.overview.title')} description={t('admin.overview.detail')} />
      {failed ? (
        <ErrorState error={failed.error} onRetry={() => void Promise.all([overview.refetch(), businesses.refetch()])} />
      ) : !overview.data || !businesses.data ? (
        <Loading rows={6} />
      ) : (
        <div className="space-y-5">
          <Network businesses={businesses.data} services={servicesOf(overview.data.services)} />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
            <Stat label={t('admin.overview.businesses')} value={formatNumber(overview.data.counts.businesses)} note={tn('admin.overview.assistants', overview.data.counts.profiles)} />
            <Stat label={t('admin.overview.conversations')} value={formatNumber(overview.data.counts.conversations_last_7_days)} note={t('admin.overview.lastWeek')} />
            <Stat label={t('admin.overview.waiting')} value={formatNumber(overview.data.counts.open_escalations)} note={t('admin.overview.waitingNote')} />
            <Stat label={t('admin.overview.failed')} value={formatNumber(overview.data.counts.failed_follow_ups)} note={t('admin.overview.failedNote')} />
            <Stat label={t('admin.overview.demos')} value={formatNumber(overview.data.counts.new_demo_requests)} note={t('admin.overview.demosNote')} />
          </div>
          <ToDo demos={overview.data.counts.new_demo_requests} businesses={businesses.data} services={overview.data.services} />
        </div>
      )}
    </>
  )
}

function ToDo({ demos, businesses, services }: { demos: number; businesses: AdminBusiness[]; services: ServiceStatus[] }) {
  const waiting = businesses.filter((business) => readiness(business) !== 'ready')
  const missing = services.filter((service) => !service.configured)
  return (
    <Card title={t('admin.overview.todo')} flush>
      {demos + waiting.length + missing.length === 0 && <p className="px-5 py-4 text-ink-2">{t('admin.overview.nothing')}</p>}
      {demos > 0 && <Row title={tn('admin.overview.answerDemos', demos)} detail={t('admin.overview.answerDemosDetail')} end={<See to="/admin/demo-requests" about={t('admin.nav.demos')} />} />}
      {waiting.map((business) => {
        const none = readiness(business) === 'noAssistant'
        return (
          <Row
            key={business.id}
            title={t(none ? 'admin.overview.noAssistant' : 'admin.overview.assignNumber', { name: business.name })}
            detail={t(none ? 'admin.overview.noAssistantDetail' : 'admin.overview.assignNumberDetail')}
            end={<See to={inBusiness(business.id)} about={business.name} />}
          />
        )
      })}
      {missing.map((service) => (
        <Row
          key={service.key}
          title={lookup('admin.missing', service.key) ?? service.name}
          detail={lookup('admin.missingDetail', service.key) ?? service.detail}
          end={<Badge>{t('admin.overview.onServer')}</Badge>}
        />
      ))}
    </Card>
  )
}

function See({ to, about }: { to: string; about: string }) {
  return (
    <ButtonLink variant="secondary" size="sm" to={to} aria-label={`${t('admin.overview.see')}: ${about}`}>
      {t('admin.overview.see')}
    </ButtonLink>
  )
}
