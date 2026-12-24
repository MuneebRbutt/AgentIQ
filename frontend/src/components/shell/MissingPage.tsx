import { Unplug } from 'lucide-react'

import { t } from '../../i18n'
import { ButtonLink, Card, EmptyState } from '../ui'

/** An address inside a dashboard that leads nowhere. The menu stays, so nobody is lost. */
export function MissingPage({ home }: { home: string }) {
  return (
    <Card flush>
      <EmptyState icon={<Unplug aria-hidden />} title={`${t('notFound.title')} ${t('notFound.titleEm')}`} action={<ButtonLink to={home}>{t('notFound.home')}</ButtonLink>}>
        {t('notFound.detail')}
      </EmptyState>
    </Card>
  )
}
