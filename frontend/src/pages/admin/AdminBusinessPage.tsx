import { Badge, ButtonLink, Card, CardLink, BackLink, PageHeader, Row, TD, Table, cx } from '../../components/ui'
import type { Assistant } from '../../api/admin'
import { t } from '../../i18n'
import { formatDate, formatRelative } from '../../lib/format'
import { readiness } from '../../lib/platform'
import { inBusiness, useBusiness } from './business-context'
import { StaffBadge } from './StaffBadge'

/** One business: what is still missing before customers can reach it, and who logs in. */
export function AdminBusinessPage() {
  const business = useBusiness()
  const unreachable = business.profiles.filter((profile) => profile.phone_numbers.length + profile.email_addresses.length === 0).length
  const ready = readiness({ profiles: business.profiles.length, unreachable_profiles: unreachable }) === 'ready'
  const owner = business.operators[0]

  return (
    <>
      <PageHeader back={<BackLink to="/admin/businesses">{t('admin.nav.businesses')}</BackLink>} title={business.name} description={ready ? t('admin.one.reachable') : t('admin.one.finish')} />
      <div className="space-y-5">
        <Card title={t('admin.one.setup')} flush>
          <Row title={t('admin.one.created')} detail={t('admin.one.since', { date: formatDate(business.created_at) })} end={<Done />} />
          <Row
            title={t('admin.one.owner')}
            detail={owner ? `${owner.full_name}, ${owner.email}` : t('admin.one.noOwner')}
            end={
              <>
                {owner ? <Done /> : <ToDo />}
                <ButtonLink variant="secondary" size="sm" to={inBusiness(business.id, 'staff')}>
                  {t('admin.one.addStaff')}
                </ButtonLink>
              </>
            }
          />
          {business.profiles.length === 0 && <Row title={t('admin.one.assistant')} detail={t('admin.one.assistantDetail')} end={<ToDo />} />}
        </Card>
        {business.profiles.map((profile) => (
          <Reach key={profile.id} businessId={business.id} profile={profile} />
        ))}
        {business.operators.length > 0 && (
          <section aria-label={t('admin.one.people')}>
            <h2 className="mb-3 text-lg">{t('admin.one.people')}</h2>
            <Table label={t('admin.one.people')} head={[t('admin.one.person'), t('account.email'), t('admin.one.lastLogin'), t('admin.one.status'), t('admin.businesses.action')]}>
              {business.operators.map((operator) => (
                <tr key={operator.id}>
                  <th scope="row" className={cx(TD, 'text-start font-bold')}>
                    {operator.full_name}
                  </th>
                  <td className={cx(TD, 'break-all')}>{operator.email}</td>
                  <td className={TD}>{operator.last_login_at ? formatRelative(operator.last_login_at) : t('admin.one.never')}</td>
                  <td className={TD}>
                    <StaffBadge person={operator} />
                  </td>
                  <td className={TD}>
                    <CardLink to={`${inBusiness(business.id, 'staff')}?who=${operator.id}`} label={t('admin.manageName', { name: operator.full_name })}>
                      {t('admin.manage')}
                    </CardLink>
                  </td>
                </tr>
              ))}
            </Table>
          </section>
        )}
      </div>
    </>
  )
}

/** How customers get to one assistant: its numbers and its addresses. */
function Reach({ businessId, profile }: { businessId: string; profile: Assistant }) {
  const numbers = profile.phone_numbers.map((item) => item.number)
  const addresses = profile.email_addresses.map((item) => item.address)
  const to = inBusiness(businessId, 'channels', profile.id)
  return (
    <Card title={profile.name} description={t(`businesses.kind.${profile.domain as 'clinic'}`)} flush>
      <Row
        title={t('admin.one.phone')}
        detail={numbers.join(', ') || t('admin.one.phoneNone')}
        end={
          <>
            {numbers.length ? <Done /> : <ToDo />}
            <ButtonLink variant={numbers.length ? 'secondary' : 'primary'} size="sm" to={to} aria-label={`${numbers.length ? t('admin.manage') : t('admin.one.assign')}: ${profile.name}`}>
              {numbers.length ? t('admin.manage') : t('admin.one.assign')}
            </ButtonLink>
          </>
        }
      />
      <Row
        title={t('admin.one.email')}
        detail={<span className="wrap-anywhere">{addresses.join(', ') || t('admin.one.emailNone')}</span>}
        end={
          <>
            {addresses.length ? <Done /> : <Badge>{t('common.optional')}</Badge>}
            <ButtonLink variant="secondary" size="sm" to={to} aria-label={`${addresses.length ? t('admin.manage') : t('admin.one.addEmail')}: ${profile.name}`}>
              {addresses.length ? t('admin.manage') : t('admin.one.addEmail')}
            </ButtonLink>
          </>
        }
      />
    </Card>
  )
}

function Done() {
  return <Badge tone="good">{t('admin.done')}</Badge>
}

function ToDo() {
  return <Badge tone="warn">{t('admin.toDo')}</Badge>
}
