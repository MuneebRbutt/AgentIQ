import { useEffect, useState } from 'react'

import { useChannelsQuery } from '../../../api/profiles'
import { Badge, Card, CopyButton, ErrorState, Loading, choice, cx } from '../../../components/ui'
import { t } from '../../../i18n'
import { useReducedMotion } from '../../../lib/useReducedMotion'
import { useProfile } from '../profile-context'
import { PreviewTitle, SetupPage } from './SetupPage'

/** The numbers and addresses customers use. The AgentIQ team connects them, so an owner
 *  only sees and copies them (FR-02, ADR-0015). */
export function ChannelsPage() {
  const { id } = useProfile()
  const channels = useChannelsQuery(id)
  return (
    <SetupPage page="channels" preview={<WhatHappens />}>
      {channels.isPending && <Loading />}
      {channels.isError && <ErrorState error={channels.error} onRetry={() => void channels.refetch()} />}
      {channels.data && (
        <>
          <Card title={t('setup.channels.phone')}>
            <Reach
              label={t('setup.channels.phone')}
              values={channels.data.phone_numbers.map((item) => item.number)}
              works={channels.data.calls_enabled}
              okWords={t('setup.channels.phoneOk')}
              none={t('setup.channels.noPhone')}
              className="text-[clamp(24px,4vw,34px)]"
            />
          </Card>
          <Card title={t('setup.channels.email')}>
            <Reach
              label={t('setup.channels.email')}
              values={channels.data.email_addresses.map((item) => item.address)}
              works={channels.data.email_enabled}
              okWords={t('setup.channels.emailOk')}
              none={t('setup.channels.noEmail')}
              className="text-[clamp(18px,2.4vw,24px)]"
            />
          </Card>
        </>
      )}
      <p className="text-ink-2">{t('setup.channels.more')}</p>
    </SetupPage>
  )
}

function Reach({ label, values, works, okWords, none, className }: { label: string; values: string[]; works: boolean; okWords: string; none: string; className: string }) {
  if (values.length === 0) return <p className="text-ink-2">{none}</p>
  return (
    <ul className="space-y-5">
      {values.map((value) => (
        <li key={value}>
          <p dir="ltr" className={cx('font-display leading-tight font-bold break-all rtl:text-end', className)}>
            {value}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <CopyButton variant="primary" label={label} value={value} />
            <Badge tone={works ? 'good' : 'warn'}>{works ? okWords : t('setup.channels.settingUp')}</Badge>
          </div>
        </li>
      ))}
    </ul>
  )
}

const WAYS = ['call', 'text', 'email'] as const
const STEP_MS = 900

/** From the customer's side to the owner's, one step at a time, for each way in. */
function WhatHappens() {
  const still = useReducedMotion()
  const [way, setWay] = useState<(typeof WAYS)[number]>('call')
  const [reached, setReached] = useState(1)
  const done = still ? 3 : reached
  useEffect(() => {
    if (reached >= 3) return
    const timer = setTimeout(() => setReached(reached + 1), STEP_MS)
    return () => clearTimeout(timer)
  }, [reached])
  return (
    <>
      <PreviewTitle title={t('setup.channels.next')}>{t('setup.channels.nextDetail')}</PreviewTitle>
      <div role="group" aria-label={t('setup.channels.next')} className="flex flex-wrap gap-2">
        {WAYS.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={item === way}
            className={choice(item === way)}
            onClick={() => {
              setWay(item)
              setReached(1)
            }}
          >
            {t(`setup.channels.ways.${item}.name`)}
          </button>
        ))}
      </div>
      <ol>
        {(['step1', 'step2', 'step3'] as const).map((step, index) => (
          <li key={step} className={cx('flex gap-3.5 transition-opacity duration-300', index >= done && 'opacity-60')}>
            <span aria-hidden className="flex flex-col items-center">
              <span className={cx('grid size-9 place-items-center rounded-full font-display font-bold text-white transition-colors duration-300', index < done ? 'bg-brand' : 'bg-ink-3 dark:bg-line-strong')}>{index + 1}</span>
              {index < 2 && (
                <span className="block h-9 w-1 bg-line">
                  <span className="block w-1 bg-brand transition-[height] duration-700" style={{ height: index + 1 < done ? '100%' : '0%' }} />
                </span>
              )}
            </span>
            <span className="pt-1.5 font-semibold">{t(`setup.channels.ways.${way}.${step}`)}</span>
          </li>
        ))}
      </ol>
    </>
  )
}
