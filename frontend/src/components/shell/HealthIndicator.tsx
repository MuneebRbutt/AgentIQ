import { RotateCw } from 'lucide-react'

import { useHealth } from '../../api/health'
import { formatTime } from '../../lib/format'
import { errorText } from '../../lib/status'
import { Button, Popover, StatusPill, cx } from '../ui'

const SERVICES: Record<string, string> = { database: 'PostgreSQL', redis: 'Redis' }

type Summary = { tone: 'good' | 'warn' | 'bad' | 'idle'; label: string }

/** The system status in the top bar: the API, PostgreSQL and Redis from /api/v1/health. */
export function HealthIndicator() {
  const health = useHealth()
  const summary: Summary = health.isPending
    ? { tone: 'idle', label: 'Checking services' }
    : health.isError
      ? { tone: 'bad', label: 'API unreachable' }
      : health.data.status === 'ok'
        ? { tone: 'good', label: 'All systems normal' }
        : { tone: 'warn', label: 'Service degraded' }

  const dot = { good: 'bg-good', warn: 'bg-warn', bad: 'bg-bad', idle: 'bg-ink-3' }[summary.tone]

  return (
    <Popover
      label={`System status: ${summary.label}`}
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
            <p className="text-[13px] font-semibold text-ink">System status</p>
            <Button
              size="sm"
              variant="ghost"
              icon={<RotateCw aria-hidden className={cx('size-3.5', health.isFetching && 'animate-spin')} />}
              onClick={() => void health.refetch()}
            >
              Check now
            </Button>
          </div>
          {health.isError ? (
            <p role="alert" className="text-[13px] text-ink-2">
              The AgentIQ API can&apos;t be reached: {errorText(health.error)}. Is the backend running?
            </p>
          ) : (
            <ul className="divide-y divide-line rounded-lg border border-line" aria-label="Service status">
              <Row name="API" status={health.data?.status ?? 'pending'} note={health.data ? `v${health.data.version}` : undefined} />
              {Object.entries(health.data?.checks ?? {}).map(([name, status]) => (
                <Row key={name} name={SERVICES[name] ?? name} status={status} />
              ))}
            </ul>
          )}
          {health.dataUpdatedAt > 0 && <p className="mt-2 text-xs text-ink-3">Checked at {formatTime(new Date(health.dataUpdatedAt).toISOString())}</p>}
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
        {note && <span className="ml-1.5 text-xs text-ink-3">{note}</span>}
      </span>
      <StatusPill status={status} label={status === 'ok' ? 'Healthy' : status === 'pending' ? 'Checking' : status === 'unavailable' ? 'Down' : status === 'degraded' ? 'Degraded' : status} />
    </li>
  )
}
