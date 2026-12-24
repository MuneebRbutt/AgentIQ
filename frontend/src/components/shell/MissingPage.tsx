import { Unplug } from 'lucide-react'

import { t } from '../../i18n'
import { usePageTitle } from '../../lib/page-title'
import { ButtonLink, Card, EmptyState } from '../ui'

/** An address inside a dashboard that leads nowhere. The menu stays, so nobody is lost. */
export function MissingPage({ home }: { home: string }) {
  const title = `${t('notFound.title')} ${t('notFound.titleEm')}`
  usePageTitle(title)
  return (
    <Card flush>
      <EmptyState icon={<Unplug aria-hidden />} title={title} action={<ButtonLink to={home}>{t('notFound.home')}</ButtonLink>}>
        {t('notFound.detail')}
      </EmptyState>
    </Card>
  )
}
