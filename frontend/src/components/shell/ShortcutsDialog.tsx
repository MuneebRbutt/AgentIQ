import { t } from '../../i18n'
import { PROFILE_PAGES } from '../../lib/profilePages'
import { Modal } from '../ui'

function Keys({ keys }: { keys: string[] }) {
  return (
    <span className="flex items-center gap-1">
      {keys.map((key, index) => (
        <span key={index} className="flex items-center gap-1">
          {index > 0 && <span className="text-2xs text-ink-3">{t('shortcuts.then')}</span>}
          <kbd className="min-w-6 rounded-md border border-line bg-surface-2 px-1.5 py-0.5 text-center font-mono text-[11px] text-ink-2 shadow-card">{key}</kbd>
        </span>
      ))}
    </span>
  )
}

/** "?" anywhere in the dashboard: every keyboard shortcut on one card. */
export function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const general = [
    { label: t('shortcuts.openPalette'), keys: ['Ctrl', 'K'] },
    { label: t('shortcuts.showList'), keys: ['?'] },
    { label: t('profiles.all'), keys: ['G', 'P'] },
  ]
  return (
    <Modal open={open} onClose={onClose} title={t('shortcuts.title')} description={t('shortcuts.description')}>
      <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
        <ul className="space-y-1">
          {general.map((row) => (
            <li key={row.label} className="flex items-center justify-between gap-3 py-1.5 text-[13px] text-ink-2">
              {row.label}
              {row.keys[0] === 'Ctrl' ? (
                <span className="flex gap-1">
                  <kbd className="rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-ink-2 shadow-card">Ctrl</kbd>
                  <kbd className="rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-ink-2 shadow-card">K</kbd>
                </span>
              ) : (
                <Keys keys={row.keys} />
              )}
            </li>
          ))}
        </ul>
        <ul className="space-y-1">
          {PROFILE_PAGES.map((page) => (
            <li key={page.segment} className="flex items-center justify-between gap-3 py-1.5 text-[13px] text-ink-2">
              {page.label}
              <Keys keys={['G', page.key.toUpperCase()]} />
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  )
}
