import { Store } from 'lucide-react'

import { ButtonLink, Card, EmptyState } from '../../components/ui'
import { t } from '../../i18n'

export function MissingBusiness() {
  return (
    <Card flush>
      <EmptyState icon={<Store aria-hidden />} title={t('businesses.missing')} action={<ButtonLink to="/app?all">{t('nav.yourBusinesses')}</ButtonLink>}>
        {t('notFound.detail')}
      </EmptyState>
    </Card>
  )
}
