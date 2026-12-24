import { Compass } from 'lucide-react'

import { ButtonLink, EmptyState } from '../components/ui'

export function NotFoundPage() {
  return (
    <EmptyState
      icon={<Compass />}
      title="This page doesn't exist"
      action={
        <ButtonLink to="/app" variant="secondary">
          Go to your profiles
        </ButtonLink>
      }
    >
      The link may be old, or the profile was deleted.
    </EmptyState>
  )
}
