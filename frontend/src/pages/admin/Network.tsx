import type { ReactNode } from 'react'
import { Link } from 'react-router'

import type { AdminBusiness } from '../../api/admin'
import { cx } from '../../components/ui'
import { t, tn } from '../../i18n'
import { readiness, readinessWord, type Service } from '../../lib/platform'
import { inBusiness } from './business-context'

const SHOWN = 6
const NODE = 48
const GAP = 14

type Node = { key: string; name: string; on: boolean; says: string; to?: string }

/** The platform as a picture: every business on one side, the services they share on the
 *  other, AgentIQ in between. A line moves only while what it stands for is connected, so
 *  a still line is where somebody has to look. */
export function Network({ businesses, services }: { businesses: AdminBusiness[]; services: Service[] }) {
  // Businesses that need help come first; the rest keep their order.
  const sorted = [...businesses].sort((a, b) => Number(readiness(a) === 'ready') - Number(readiness(b) === 'ready'))
  const shown = sorted.length > SHOWN ? sorted.slice(0, SHOWN - 1) : sorted
  const rest = sorted.length - shown.length
  const left: Node[] = shown.map((business) => {
    const state = readiness(business)
    return { key: business.id, name: business.name, on: state === 'ready', says: readinessWord(state), to: inBusiness(business.id) }
  })
  const allReady = sorted.slice(shown.length).every((business) => readiness(business) === 'ready')
  if (rest > 0) left.push({ key: 'rest', name: tn('admin.overview.more', rest), on: allReady, says: allReady ? t('admin.ready') : t('admin.businesses.needsSetup'), to: '/admin/businesses' })
  if (businesses.length === 0) left.push({ key: 'none', name: t('admin.businesses.none'), on: false, says: t('admin.businesses.add'), to: '/admin/businesses/new' })
  const right: Node[] = services.map((service) => ({ key: service.name, name: service.name, on: service.on, says: service.on ? t('admin.overview.connected') : t('admin.overview.notSetUp') }))
  const rows = Math.max(left.length, right.length, 1)
  const height = rows * NODE + (rows - 1) * GAP

  return (
    <div className="grid gap-6 rounded-3xl bg-night p-5 text-white sm:grid-cols-2 sm:p-7 lg:grid-cols-[minmax(0,17rem)_minmax(2rem,1fr)_auto_minmax(2rem,1fr)_minmax(0,17rem)] lg:items-center lg:gap-0">
      <Side title={t('admin.overview.businesses')} nodes={left} />
      <Lines nodes={left} height={height} />
      <div aria-hidden className="grid size-28 place-items-center rounded-full bg-brand font-display text-lg font-bold max-lg:hidden">AgentIQ</div>
      <Lines nodes={right} height={height} away />
      <Side title={t('admin.overview.services')} nodes={right} />
    </div>
  )
}

function Side({ title, nodes }: { title: string; nodes: Node[] }) {
  return (
    <section className="min-w-0">
      <h2 className="mb-3 text-base lg:sr-only">{title}</h2>
      <ul className="flex flex-col" style={{ gap: GAP }}>
        {nodes.map((node) => (
          <li key={node.key}>
            <Box to={node.to}>
              <span aria-hidden className={cx('size-3 shrink-0 rounded-full', node.on ? 'bg-mood-happy' : 'bg-agent-mood')} />
              <span className="min-w-0 truncate font-bold">{node.name}</span>
              <span className={cx('ms-auto shrink-0 text-[12.5px]', node.on ? 'sr-only' : 'text-white/80')}>{node.says}</span>
            </Box>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Box({ to, children }: { to?: string; children: ReactNode }) {
  const look = 'flex h-12 items-center gap-3 rounded-[14px] bg-white/8 px-4 text-sm'
  return to ? (
    <Link to={to} className={cx(look, 'hover:bg-white/15')}>
      {children}
    </Link>
  ) : (
    <div className={look}>{children}</div>
  )
}

/** Curves from each box to the middle (`away`: from the middle to each box). */
function Lines({ nodes, height, away = false }: { nodes: Node[]; height: number; away?: boolean }) {
  const top = (height - (nodes.length * NODE + (nodes.length - 1) * GAP)) / 2
  return (
    <svg aria-hidden viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" style={{ height }} className="w-full max-lg:hidden rtl:-scale-x-100">
      {nodes.map((node, index) => {
        const y = top + index * (NODE + GAP) + NODE / 2
        const middle = height / 2
        return (
          <path
            key={node.key}
            d={away ? `M0 ${middle}C50 ${middle} 50 ${y} 100 ${y}` : `M0 ${y}C50 ${y} 50 ${middle} 100 ${middle}`}
            fill="none"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
            strokeDasharray={node.on ? '5 7' : '2 10'}
            className={node.on ? 'animate-flow stroke-mood-happy' : 'stroke-agent-mood'}
          />
        )
      })}
    </svg>
  )
}
