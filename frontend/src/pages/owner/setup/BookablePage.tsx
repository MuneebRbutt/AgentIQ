import { Plus, Trash2, UserRound } from 'lucide-react'
import { useEffect, useRef } from 'react'

import { Button, Card, choice, cx } from '../../../components/ui'
import { t, tn } from '../../../i18n'
import { byNight, laneColor, resourcesFor, type Resource } from '../../../lib/catalog'
import { newId } from '../../../lib/new-items'
import { useProfileDraft } from '../../../lib/useProfileDraft'
import { useProfile } from '../profile-context'
import { Count, TextField } from './fields'
import { PreviewTitle, SetupPage } from './SetupPage'

/** The doctors, rooms or tables bookings are made for (FR-08-04, ADR-0002). */
export function BookablePage() {
  const form = useProfileDraft(useProfile())
  const { draft, set } = form
  const services = draft.services
  const people = draft.resources.reduce((sum, resource) => sum + (resource.quantity || 0) * (resource.capacity || 0), 0)

  const list = useRef<HTMLDivElement>(null)
  const added = useRef(false)
  useEffect(() => {
    if (added.current) list.current?.querySelector<HTMLInputElement>('section:last-of-type input')?.focus()
    added.current = false
  }, [draft.resources.length])

  function add() {
    added.current = true
    const last = draft.resources[draft.resources.length - 1]
    set(['resources'], [...draft.resources, { id: newId(), name: '', kind: last?.kind ?? '', quantity: 1, capacity: last?.capacity ?? 1, service_ids: [] }])
  }

  return (
    <SetupPage
      page="bookable"
      form={form}
      preview={
        <>
          <PreviewTitle title={byNight(draft) ? t('setup.bookable.sameNight') : t('setup.bookable.same')}>{t('setup.bookable.sameDetail')}</PreviewTitle>
          <p>
            <span className="font-display text-[44px] leading-none font-bold">{people}</span> <span className="text-ink-2">{tn('setup.bookable.people', people)}</span>
          </p>
          {draft.resources.map((resource) => (
            <Units key={resource.id} resource={resource} color={laneColor(draft, resource.id)} />
          ))}
          <h3>{t('setup.bookable.offered')}</h3>
          <dl>
            {services.map((service) => {
              const names = resourcesFor(draft, service.id).map((resource) => resource.name || t('setup.bookable.new'))
              return (
                <div key={service.id} className="border-t border-line py-3 text-sm">
                  <dt className="font-bold">{service.name}</dt>
                  <dd className={names.length ? 'text-ink-2' : 'font-semibold text-bad'}>{names.length ? names.join(t('setup.bookable.offeredOr')) : t('setup.bookable.nobody')}</dd>
                </div>
              )
            })}
          </dl>
        </>
      }
    >
      <div ref={list} className="space-y-5">
        {draft.resources.map((resource, index) => (
          <Card
            key={resource.id}
            title={
              <span className="flex items-center gap-2.5">
                <span aria-hidden className={cx('size-3 rounded-full', laneColor(draft, resource.id))} />
                {resource.name || t('setup.bookable.new')}
              </span>
            }
            actions={
              draft.resources.length > 1 && (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 aria-hidden className="size-4" />}
                  aria-label={t('setup.bookable.remove', { name: resource.name || t('setup.bookable.new') })}
                  onClick={() => set(['resources'], draft.resources.filter((item) => item !== resource))}
                >
                  {t('common.remove')}
                </Button>
              )
            }
          >
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField path={['resources', index, 'name']} label={t('setup.bookable.name')} maxLength={200} />
                <TextField path={['resources', index, 'kind']} label={t('setup.bookable.kind')} hint={t('setup.bookable.kindHint')} maxLength={200} />
              </div>
              <TextField path={['resources', index, 'description']} label={t('setup.bookable.description')} hint={t('setup.bookable.descriptionHint')} maxLength={1000} optional />
              {services.length > 1 && <Takes resource={resource} services={services} onChange={(ids) => set(['resources', index, 'service_ids'], ids)} />}
              <Count path={['resources', index, 'quantity']} label={t('setup.bookable.quantity')} hint={t('setup.bookable.quantityHint')} min={1} max={1000} />
              <Count path={['resources', index, 'capacity']} label={t('setup.bookable.capacity')} hint={t('setup.bookable.capacityHint')} min={1} max={1000} />
            </div>
          </Card>
        ))}
      </div>
      <Button variant="secondary" icon={<Plus aria-hidden className="size-4" />} onClick={add}>
        {t('setup.bookable.add')}
      </Button>
    </SetupPage>
  )
}

/** Which services it takes. All of them is saved as an empty list, so a service added
 *  later is included too (ADR-0002). */
function Takes({ resource, services, onChange }: { resource: Resource; services: { id: string; name: string }[]; onChange: (ids: string[]) => void }) {
  const taken = resource.service_ids?.length ? resource.service_ids : services.map((service) => service.id)
  function toggle(id: string) {
    const next = taken.includes(id) ? taken.filter((item) => item !== id) : [...taken, id]
    if (next.length > 0) onChange(next.length === services.length ? [] : next)
  }
  return (
    <div role="group" aria-label={t('setup.bookable.takes')}>
      <p className="mb-2 text-sm font-semibold">{t('setup.bookable.takes')}</p>
      <div className="flex flex-wrap gap-2">
        {services.map((service) => {
          const on = taken.includes(service.id)
          const only = on && taken.length === 1
          return (
            <button key={service.id} type="button" aria-pressed={on} aria-disabled={only || undefined} title={only ? t('setup.bookable.takesOne') : undefined} onClick={() => toggle(service.id)} className={choice(on, 'whitespace-normal!')}>
              {service.name || t('setup.services.new')}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const UNITS_SHOWN = 12
const PEOPLE_SHOWN = 8

/** One box for every booking it can take at once, with a place for each person. */
function Units({ resource, color }: { resource: Resource; color: string }) {
  const units = Math.max(0, resource.quantity || 0)
  const seats = Math.max(0, resource.capacity || 0)
  return (
    <div>
      <p className="mb-2 text-sm font-bold">{resource.name || t('setup.bookable.new')}</p>
      <div aria-hidden className="flex flex-wrap items-center gap-2">
        {Array.from({ length: Math.min(units, UNITS_SHOWN) }, (_, unit) => (
          <span key={unit} className={cx('flex max-w-24 animate-pop-in flex-wrap gap-1 rounded-xl p-2 text-white', color)}>
            {Array.from({ length: Math.min(seats, PEOPLE_SHOWN) }, (_, seat) => (
              <UserRound key={seat} className="size-4 fill-current" />
            ))}
            {seats > PEOPLE_SHOWN && <span className="text-xs font-bold">+{seats - PEOPLE_SHOWN}</span>}
          </span>
        ))}
        {units > UNITS_SHOWN && <span className="text-sm font-semibold text-ink-2">{t('setup.bookable.more', { count: units - UNITS_SHOWN })}</span>}
      </div>
    </div>
  )
}
