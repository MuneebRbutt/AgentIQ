import { Plus, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Badge, Button, Card, CardLink, Notice, cx } from '../../../components/ui'
import { t, tn } from '../../../i18n'
import { byNight, lengthOf, price, resourcesFor, type Config } from '../../../lib/catalog'
import { clock } from '../../../lib/days'
import { lengthWords } from '../../../lib/lengths'
import { countUnder } from '../../../lib/errors'
import { at } from '../../../lib/nav'
import { newId } from '../../../lib/new-items'
import { useProfileDraft } from '../../../lib/useProfileDraft'
import { useProfile } from '../profile-context'
import { NumberField, Slider, TextField } from './fields'
import { PreviewTitle, SetupPage, Talk } from './SetupPage'

const SLIDER_MAX = 240

/** What can be booked, for how long and for how much (FR-08-04). */
export function ServicesPage() {
  const profile = useProfile()
  const form = useProfileDraft(profile)
  const { draft, set } = form
  const [chosen, setChosen] = useState(0)
  const index = Math.min(chosen, draft.services.length - 1)
  const service = draft.services[index]
  const nights = byNight(draft)
  const name = service.name || t('setup.services.new')
  // Something that can only be booked for this service would silently take every service.
  const tied = draft.resources.find((resource) => resource.service_ids?.length === 1 && resource.service_ids[0] === service.id)

  // A new service is ready to be named straight away.
  const nameField = useRef<HTMLInputElement & HTMLTextAreaElement>(null)
  const added = useRef(false)
  useEffect(() => {
    if (added.current) nameField.current?.focus()
    added.current = false
  }, [draft.services.length])

  function add() {
    added.current = true
    set(['services'], [...draft.services, { id: newId(), name: '', price: null, ...(nights ? {} : { duration_minutes: 30 }) }])
    setChosen(draft.services.length)
  }

  function remove() {
    set(
      ['resources'],
      draft.resources.map((resource) => ({ ...resource, service_ids: resource.service_ids?.filter((id) => id !== service.id) })),
    )
    set(['services'], draft.services.filter((item) => item !== service))
    setChosen(Math.max(0, index - 1))
  }

  return (
    <SetupPage
      page="services"
      form={form}
      preview={
        <>
          <PreviewTitle title={t('setup.gets')}>{t('setup.services.getsDetail')}</PreviewTitle>
          <Talk ask={t('setup.services.ask', { name })} reply={reply(draft, index)} />
          {!nights && <Fits minutes={lengthOf(draft, service.id)} />}
        </>
      }
    >
      <Card flush title={t('setup.services.list')}>
        <ul>
          {draft.services.map((item, position) => (
            <li key={item.id}>
              <button
                type="button"
                aria-pressed={position === index}
                onClick={() => setChosen(position)}
                className={cx('flex min-h-14 w-full flex-wrap items-center gap-x-4 gap-y-1 border-b border-line px-5 py-2.5 text-start transition-colors', position === index ? 'bg-brand-soft' : 'hover:bg-surface-2')}
              >
                <strong className="flex-[1_1_180px] break-words">{item.name || t('setup.services.new')}</strong>
                {countUnder(form.errors, `services.${position}`) > 0 && <Badge tone="bad">{t('setup.problem')}</Badge>}
                {!nights && <span className="min-w-16 text-ink-2">{lengthWords(lengthOf(draft, item.id))}</span>}
                <span className={cx('min-w-24 text-end', item.price == null && 'text-ink-3')}>{price(draft, item.price) ?? t('setup.services.noPrice')}</span>
              </button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={add} className="flex min-h-13 w-full items-center gap-2 rounded-b-2xl px-5 font-bold text-link hover:bg-surface-2">
          <Plus aria-hidden className="size-4" />
          {t('setup.services.add')}
        </button>
      </Card>
      <Card title={t('setup.services.edit')}>
        <div key={service.id} className="space-y-4">
          {resourcesFor(draft, service.id).length === 0 && (
            <Notice tone="warn" action={<CardLink to={at(profile.id, 'setup', 'bookable')}>{t('setup.services.choose')}</CardLink>}>
              {t('setup.services.nobody')}
            </Notice>
          )}
          <TextField path={['services', index, 'name']} label={t('setup.services.name')} maxLength={200} inputRef={nameField} />
          <TextField path={['services', index, 'description']} label={t('setup.services.description')} hint={t('setup.services.descriptionHint')} rows={2} maxLength={1000} optional />
          {!nights && (
            <Slider
              label={t('setup.services.length')}
              shown={lengthWords(lengthOf(draft, service.id))}
              value={lengthOf(draft, service.id)}
              min={5}
              max={Math.max(SLIDER_MAX, lengthOf(draft, service.id))}
              step={5}
              ends={[lengthWords(5), lengthWords(Math.max(SLIDER_MAX, lengthOf(draft, service.id)))]}
              onChange={(minutes) => set(['services', index, 'duration_minutes'], minutes)}
            />
          )}
          <NumberField path={['services', index, 'price']} label={t('setup.services.price', { currency: draft.currency ?? 'PKR' })} min={0} step={1} optional />
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" icon={<Trash2 aria-hidden className="size-4" />} disabled={draft.services.length === 1 || !!tied} onClick={remove}>
              {t('setup.services.remove')}
            </Button>
            {draft.services.length === 1 ? (
              <span className="text-sm text-ink-2">{t('setup.services.last')}</span>
            ) : (
              tied && <span className="flex-1 basis-52 text-sm text-ink-2">{t('setup.services.onlyOne', { name: tied.name })}</span>
            )}
          </div>
        </div>
      </Card>
    </SetupPage>
  )
}

function reply(config: Config, index: number): string {
  const service = config.services[index]
  const cost = price(config, service.price)
  if (!cost) return t('setup.services.replyNoPrice')
  if (byNight(config)) return t('setup.services.reply', { price: cost })
  return t('setup.services.replyLong', { price: cost, length: lengthWords(lengthOf(config, service.id)) })
}

const START = 10 * 60

/** How many visits of this length one doctor or table takes, as blocks in an hour. */
function Fits({ minutes }: { minutes: number }) {
  const span = Math.max(1, Math.ceil(minutes / 60)) * 60
  const count = Math.floor(span / minutes)
  const [from, to] = [clock(START), clock(START + span)]
  return (
    <div>
      <p className="font-bold">{tn('setup.services.fits', count, { from, to })}</p>
      <div aria-hidden className="mt-2 flex h-13 gap-0.5 overflow-hidden rounded-xl border border-line bg-surface">
        {Array.from({ length: count }, (_, block) => (
          <span key={block} className="bg-brand transition-[width] duration-300 ease-out" style={{ width: `${(minutes / span) * 100}%` }} />
        ))}
      </div>
      <div aria-hidden className="mt-1 flex justify-between font-mono text-xs text-ink-3">
        <span>{from}</span>
        <span>{to}</span>
      </div>
    </div>
  )
}
