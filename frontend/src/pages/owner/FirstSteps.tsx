import { useState } from 'react'

import { useSessionsQuery } from '../../api/operations'
import { useChannelsQuery, useTemplateQuery } from '../../api/profiles'
import { Button, ButtonLink, PageHeader, cx } from '../../components/ui'
import { t, tn } from '../../i18n'
import { isAnswering } from '../../lib/channels'
import { at } from '../../lib/nav'
import { sameAs } from '../../lib/templates'
import { useProfile } from './profile-context'

type Step = { id: 'business' | 'services' | 'bookable' | 'hours' | 'try' | 'phone'; done: boolean; to: string; example?: boolean }

const key = (profileId: string) => `agentiq.checked.${profileId}`

function readChecked(profileId: string): string[] {
  try {
    return JSON.parse(localStorage.getItem(key(profileId)) ?? '[]') as string[]
  } catch {
    return []
  }
}

/** Home for a business nobody has called yet: what is left to do, worked out from what is
 *  really there. An example that happens to be right can be confirmed (NFR02, UC-08). */
export function FirstSteps() {
  const { id, config, domain } = useProfile()
  const template = useTemplateQuery(domain)
  const channels = useChannelsQuery(id)
  const chats = useSessionsQuery(id, { limit: 1 })
  const [checked, setChecked] = useState(() => readChecked(id))

  const changed = (part: 'services' | 'resources' | 'opening_hours') => !!template.data && !sameAs(config, template.data, part)
  const own = (step: string, part: 'services' | 'resources' | 'opening_hours') => {
    const done = changed(part) || checked.includes(step)
    return { done, example: !done }
  }
  const steps: Step[] = [
    { id: 'business', done: !!(config.contact?.phone || config.contact?.address), to: 'setup/business' },
    { id: 'services', ...own('services', 'services'), to: 'setup/services' },
    { id: 'bookable', ...own('bookable', 'resources'), to: 'setup/bookable' },
    { id: 'hours', ...own('hours', 'opening_hours'), to: 'setup/hours' },
    { id: 'try', done: !!chats.data?.length, to: 'setup/try' },
    { id: 'phone', done: isAnswering(channels.data), to: 'setup/channels' },
  ]
  const left = steps.filter((step) => !step.done).length
  const percent = ((steps.length - left) / steps.length) * 100

  function confirm(step: string) {
    const next = [...checked, step]
    setChecked(next)
    try {
      localStorage.setItem(key(id), JSON.stringify(next))
    } catch {
      // Storage blocked: it counts until the page is closed.
    }
  }

  return (
    <>
      <PageHeader title={t('start.title')} description={left ? tn('start.left', left) : t('start.ready')} />
      <div role="progressbar" aria-label={t('start.progress')} aria-valuenow={Math.round(percent)} className="mb-7 h-3 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-mood-happy transition-[width] duration-500 ease-out" style={{ width: `${percent}%` }} />
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <ol className="overflow-hidden rounded-2xl border border-line bg-surface">
          {steps.map((step) => (
            <li key={step.id} className="flex flex-wrap items-center gap-x-4 gap-y-2.5 border-b border-line px-5 py-4 last:border-b-0">
              <Tick done={step.done} />
              <div className="min-w-0 flex-[1_1_200px]">
                <strong>{t(`start.steps.${step.id}.title`)}</strong>
                <p className="text-[13.5px] text-ink-2">
                  {step.done ? t('start.done') : step.example ? t('start.exampleNote') : step.id === 'phone' ? t('start.phoneNote') : t('start.toDo')}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {step.example && (
                  <Button variant="secondary" onClick={() => confirm(step.id)}>
                    {t('start.right')}
                  </Button>
                )}
                <ButtonLink variant="secondary" to={at(id, step.to)} aria-label={`${t('common.open')} ${t(`start.steps.${step.id}.title`)}`}>
                  {t('common.open')}
                </ButtonLink>
              </div>
            </li>
          ))}
        </ol>
        <section aria-label={t('start.can')} className="space-y-3 rounded-3xl border border-line bg-surface-2 p-6">
          <div>
            <h2 className="text-[22px]">{t('start.can')}</h2>
            <p className="text-ink-2">{t('start.canDetail')}</p>
          </div>
          {steps.map((step) => (
            <div key={step.id} className={cx('rounded-[14px] border px-4 py-3 transition-colors duration-500', step.done ? 'border-good-line bg-good-soft' : 'border-line bg-surface text-ink-2')}>
              <strong>{t(`start.steps.${step.id}.does`)}</strong>
              <p className="text-[13.5px]">{step.done ? t('start.now') : t('start.notYet')}</p>
            </div>
          ))}
        </section>
      </div>
    </>
  )
}

function Tick({ done }: { done: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 28 28" className="size-7 shrink-0">
      <circle cx="14" cy="14" r="12" strokeWidth="2" className={cx('transition-colors duration-500', done ? 'fill-mood-happy stroke-mood-happy' : 'fill-surface stroke-mood-calm')} />
      <path d="M8 14.5l4 4 8-9" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className={cx('transition-opacity duration-500', done ? 'opacity-100' : 'opacity-0')} />
    </svg>
  )
}
