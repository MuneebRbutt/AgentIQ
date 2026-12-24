import { Compass } from 'lucide-react'

import { ButtonLink, EmptyState } from '../components/ui'
import { t } from '../i18n'

export function NotFoundPage() {
  return (
    <EmptyState
      icon={<Compass />}
      title={t('notFound.title')}
      action={
        <ButtonLink to="/app" variant="secondary">
          {t('notFound.action')}
        </ButtonLink>
      }
    >
      {t('notFound.detail')}
    </EmptyState>
  )
}
