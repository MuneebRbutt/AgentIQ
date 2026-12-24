import type { ReactNode } from 'react'

import { t } from '../../i18n'
import { errorText } from '../../lib/status'
import { Button } from './Button'

/** The question before something is removed, asked on the page where the button was. */
export function AskFirst({ title, yes, busy, error, onYes, onNo, children }: { title: ReactNode; yes: ReactNode; busy: boolean; error?: unknown; onYes: () => void; onNo: () => void; children: ReactNode }) {
  return (
    <div role="alert" className="rounded-2xl bg-bad-soft p-4">
      <strong className="break-words">{title}</strong>
      <p className="mt-0.5 mb-3 text-ink-2">{children}</p>
      {error != null && <p className="mb-3 font-semibold text-bad">{errorText(error)}</p>}
      <div className="flex flex-wrap gap-2">
        <Button variant="danger" loading={busy} onClick={onYes}>
          {yes}
        </Button>
        <Button variant="secondary" onClick={onNo}>
          {t('common.keepIt')}
        </Button>
      </div>
    </div>
  )
}
