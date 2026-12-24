import type { Staff } from '../../api/admin'
import { Badge } from '../../components/ui'
import { t } from '../../i18n'

export function StaffBadge({ person }: { person: Staff }) {
  if (!person.is_active) return <Badge>{t('admin.staff.off')}</Badge>
  if (person.locked_until) return <Badge tone="warn">{t('admin.staff.locked')}</Badge>
  return <Badge tone="good">{t('admin.staff.canLogIn')}</Badge>
}
