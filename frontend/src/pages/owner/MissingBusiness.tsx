import { Store } from 'lucide-react'

import { ButtonLink, Card, EmptyState } from '../../components/ui'
import { t } from '../../i18n'
import { usePageTitle } from '../../lib/page-title'

export function MissingBusiness() {
  usePageTitle(t('businesses.missing'))
  return (
    <Card flush>
      <EmptyState icon={<Store aria-hidden />} title={t('businesses.missing')} action={<ButtonLink to="/app">{t('businesses.openYours')}</ButtonLink>}>
        {t('notFound.detail')}
      </EmptyState>
    </Card>
  )
}
