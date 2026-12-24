import { RotateCw } from 'lucide-react'

import { useHealth } from '../../api/health'
import { formatTime } from '../../lib/format'
import { t } from '../../i18n'
import { errorText, labelFor } from '../../lib/status'
import { Button, Popover, StatusPill, cx } from '../ui'

const SERVICES: Record<string, string> = { database: 'PostgreSQL', redis: 'Redis' }

type Summary = { tone: 'good' | 'warn' | 'bad' | 'idle'; label: string }

/** The system status in the top bar: the API, PostgreSQL and Redis from /api/v1/health. */
export function HealthIndicator() {
  const health = useHealth()
  const summary: Summary = health.isPending
    ? { tone: 'idle', label: t('health.checking') }
    : health.isError
      ? { tone: 'bad', label: t('health.unreachable') }
      : health.data.status === 'ok'
        ? { tone: 'good', label: t('health.normal') }
        : { tone: 'warn', label: t('health.degraded') }

  const dot = { good: 'bg-good', warn: 'bg-warn', bad: 'bg-bad', idle: 'bg-ink-3' }[summary.tone]

  return (
    <Popover
      label={t('health.label', { summary: summary.label })}
      triggerClassName="flex h-9 items-center gap-2 rounded-lg px-2.5 text-[13px] text-ink-2 hover:bg-surface-2 hover:text-ink"
      className="w-72"
      trigger={
        <>
          <span className="relative flex size-2.5">
            {summary.tone !== 'good' && summary.tone !== 'idle' && <span className={cx('absolute inset-0 animate-ping rounded-full opacity-60', dot)} />}
            <span className={cx('relative size-2.5 rounded-full ring-2 ring-surface', dot)} />
          </span>
          <span className="hidden md:inline">{summary.label}</span>
        </>
      }
    >
      {() => (
        <div className="p-2">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[13px] font-semibold text-ink">{t('health.title')}</p>
            <Button
              size="sm"
              variant="ghost"
              icon={<RotateCw aria-hidden className={cx('size-3.5', health.isFetching && 'animate-spin')} />}
              onClick={() => void health.refetch()}
            >
              {t('health.checkNow')}
            </Button>
          </div>
          {health.isError ? (
            <p role="alert" className="text-[13px] text-ink-2">
              {t('health.unreachableDetail', { error: errorText(health.error) })}
            </p>
          ) : (
            <ul className="divide-y divide-line rounded-lg border border-line" aria-label={t('health.services')}>
              <Row name="API" status={health.data?.status ?? 'pending'} note={health.data ? `v${health.data.version}` : undefined} />
              {Object.entries(health.data?.checks ?? {}).map(([name, status]) => (
                <Row key={name} name={SERVICES[name] ?? name} status={status} />
              ))}
            </ul>
          )}
          {health.dataUpdatedAt > 0 && <p className="mt-2 text-xs text-ink-3">{t('health.checkedAt', { time: formatTime(new Date(health.dataUpdatedAt).toISOString()) })}</p>}
        </div>
      )}
    </Popover>
  )
}

function Row({ name, status, note }: { name: string; status: string; note?: string }) {
  return (
    <li className="flex items-center justify-between gap-2 px-3 py-2 text-[13px]">
      <span className="text-ink">
        {name}
        {note && <span className="ms-1.5 text-xs text-ink-3">{note}</span>}
      </span>
      <StatusPill status={status} label={labelFor(status === 'pending' ? 'checking' : status)} />
    </li>
  )
}
