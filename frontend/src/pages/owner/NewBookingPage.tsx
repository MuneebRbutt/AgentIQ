import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'

import { ApiError, api, unwrap } from '../../api/client'
import { useDayQuery } from '../../api/operations'
import { Landing } from '../../components/bookings/Landing'
import { Stepper } from '../../components/bookings/Stepper'
import { TimeGrid } from '../../components/bookings/TimeGrid'
import { BackLink, Button, Card, ErrorState, Field, Loading, Notice, PageHeader, choice, useToast } from '../../components/ui'
import { t, tn } from '../../i18n'
import { openRanges } from '../../lib/calendar'
import { byNight, lengthOf, resourceName, resourcesFor, serviceName, stepOf, type Config } from '../../lib/catalog'
import { addDays, dayOf, formatDay, isDay, minutesOf, clock } from '../../lib/days'
import { formatClock } from '../../lib/format'
import { at } from '../../lib/nav'
import { errorText } from '../../lib/status'
import { useNow } from '../../lib/useNow'
import { useProfile } from './profile-context'

/** A booking made by the team, with the same rules a caller gets: only times that are really
 *  free can be chosen, and the API checks once more (FR-04-01, FR-04-02). */
export function NewBookingPage() {
  const { id, config } = useProfile()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const toast = useToast()
  const [params] = useSearchParams()
  const today = dayOf(useNow(60_000), config.timezone)
  const nightly = byNight(config)
  const rules = config.booking_rules
  const fewest = rules.min_party_size ?? 1
  const manyPeople = rules.max_party_size > fewest
  const services = config.services.filter((service) => resourcesFor(config, service.id).length > 0)

  const [serviceId, setServiceId] = useState(services[0]?.id ?? '')
  const [resourceId, setResourceId] = useState<string | null>(null)
  const [day, setDay] = useState(() => {
    const asked = params.get('day')
    return asked && isDay(asked) && asked >= today ? asked : (openDays(config, today)[0] ?? today)
  })
  const [party, setParty] = useState(Math.max(fewest, manyPeople ? 2 : 1))
  const [nights, setNights] = useState(1)
  const [start, setStart] = useState<string | null>(null)
  const [person, setPerson] = useState({ name: '', phone: '', email: '', notes: '' })
  const [details, setDetails] = useState<Record<string, string>>({})
  const [tried, setTried] = useState(false)
  const form = useRef<HTMLFormElement>(null)

  const resources = resourcesFor(config, serviceId)
  const fitting = resources.filter((resource) => resource.capacity >= party)
  const options = useDayQuery(id, serviceId ? { service_id: serviceId, day, party_size: party, ...(nightly ? { nights } : { step_minutes: stepOf(config, serviceId) }) } : null)
  const list = options.data ?? []
  // Times that have passed are no use to anyone; taken ones are shown crossed out.
  const coming = list.filter((item) => item.reason !== 'too_soon')
  // A night has one option, so it is chosen as soon as the day is.
  const option = nightly ? (list[0]?.available ? list[0] : undefined) : list.find((item) => item.starts_at === start && item.available)
  const wanted = resourceId ?? option?.resource_ids[0] ?? null
  const spot = option && wanted && option.resource_ids.includes(wanted) ? { option, resourceId: wanted } : null

  const needsEmail = rules.required_details?.includes('email') ?? false
  const missing = {
    name: person.name.trim() ? [] : [t('bookings.nameMissing')],
    phone: person.phone.replace(/\D/g, '').length >= 6 ? [] : [t('bookings.phoneMissing')],
    email: needsEmail && !person.email.includes('@') ? [t('bookings.emailMissing')] : [],
  }
  const missingDetails = (rules.custom_fields ?? []).filter((field) => field.required !== false && !details[field.key]?.trim()).map((field) => field.key)
  const gaps = missing.name.length + missing.phone.length + missing.email.length + missingDetails.length > 0

  const book = useMutation({
    mutationFn: (place: NonNullable<typeof spot>) =>
      unwrap(
        api.POST('/api/v1/profiles/{profile_id}/bookings', {
          params: { path: { profile_id: id } },
          body: {
            service_id: serviceId,
            party_size: party,
            // The business's own clock, without an offset: that is what the API expects.
            start: nightly ? `${day}T00:00` : `${dayOf(place.option.starts_at, config.timezone)}T${clock(minutesOf(place.option.starts_at, config.timezone))}`,
            nights: nightly ? nights : null,
            resource_id: place.resourceId,
            customer: { name: person.name, phone: person.phone, email: person.email.trim() || null },
            details: Object.fromEntries(Object.entries(details).filter(([, value]) => value.trim())),
            notes: person.notes.trim() || null,
          },
        }),
      ),
    onSuccess: async (booking) => {
      await queryClient.invalidateQueries({ queryKey: ['bookings', id] })
      toast.success(t('bookings.bookedCode', { code: booking.reference }), config.follow_up?.confirmation === false ? undefined : t('bookings.confirmationComing'))
      void navigate(at(id, 'bookings', booking.id))
    },
    onError: () => void options.refetch(),
  })
  const justTaken = book.error instanceof ApiError && book.error.status === 409

  function change(update: () => void) {
    book.reset()
    update()
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    setTried(true)
    if (gaps) {
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    if (spot) book.mutate(spot)
  }

  const who = person.name.trim() || t('bookings.newCustomer')
  const what = serviceName(config, serviceId)

  return (
    <>
      <PageHeader back={<BackLink to={`${at(id, 'bookings')}?day=${day}`}>{t('bookings.back')}</BackLink>} title={t('bookings.newTitle')} description={t('bookings.newDetail')} />
      <form ref={form} noValidate onSubmit={submit} className="grid items-start gap-5 xl:grid-cols-2">
        <div className="min-w-0 space-y-5">
          <Card title={nightly ? t('bookings.what') : t('bookings.whatWith')}>
            <div className="space-y-5">
              {services.length > 1 && (
                <div role="group" aria-label={t('bookings.service')} className="flex flex-wrap gap-2">
                  {services.map((service) => (
                    <button
                      key={service.id}
                      type="button"
                      aria-pressed={service.id === serviceId}
                      className={choice(service.id === serviceId)}
                      onClick={() =>
                        change(() => {
                          setServiceId(service.id)
                          setStart(null)
                          if (!resourcesFor(config, service.id).some((resource) => resource.id === resourceId)) setResourceId(null)
                        })
                      }
                    >
                      {service.name}
                    </button>
                  ))}
                </div>
              )}
              {(manyPeople || nightly) && (
                <div className="flex flex-wrap gap-x-8 gap-y-4">
                  {manyPeople && (
                    <Stepper label={t('bookings.howMany')} value={party} min={fewest} max={rules.max_party_size} words={tn('bookings.people', party)} onChange={(value) => change(() => setParty(value))} />
                  )}
                  {nightly && <Stepper label={t('bookings.howManyNights')} value={nights} min={1} max={rules.max_nights ?? 365} words={tn('bookings.nights', nights)} onChange={(value) => change(() => setNights(value))} />}
                </div>
              )}
              {resources.length > 1 && (
                <div role="group" aria-label={t('bookings.with')} className="flex flex-wrap gap-2">
                  <button type="button" aria-pressed={resourceId === null} className={choice(resourceId === null)} onClick={() => change(() => setResourceId(null))}>
                    {t('bookings.anyone')}
                  </button>
                  {resources.map((resource) => (
                    <button
                      key={resource.id}
                      type="button"
                      aria-pressed={resource.id === resourceId}
                      disabled={resource.capacity < party}
                      className={choice(resource.id === resourceId, 'disabled:line-through disabled:opacity-55')}
                      onClick={() => change(() => setResourceId(resource.id))}
                    >
                      {resource.name}
                    </button>
                  ))}
                </div>
              )}
              {fitting.length === 0 && <p className="font-semibold text-bad">{t('bookings.tooBig')}</p>}
            </div>
          </Card>

          <Card title={nightly ? t('bookings.whenNight') : t('bookings.when')}>
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {openDays(config, today).map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={item === day}
                    className={choice(item === day)}
                    onClick={() =>
                      change(() => {
                        setDay(item)
                        setStart(null)
                      })
                    }
                  >
                    {item === today ? t('common.today') : item === addDays(today, 1) ? t('common.tomorrow') : formatDay(item, { weekday: 'long' })}
                  </button>
                ))}
                <Field label={t('bookings.anotherDay')} hideLabel className="w-44">
                  {(props) => (
                    <input
                      {...props}
                      type="date"
                      min={today}
                      max={addDays(today, rules.max_advance_days ?? 90)}
                      value={day}
                      onChange={(event) =>
                        isDay(event.target.value) &&
                        change(() => {
                          setDay(event.target.value)
                          setStart(null)
                        })
                      }
                    />
                  )}
                </Field>
              </div>
              <p aria-live="polite" className="font-display text-lg font-bold">
                {formatDay(day)}
              </p>
              {options.isPending && serviceId && <Loading rows={2} />}
              {options.isError && <ErrorState error={options.error} onRetry={() => void options.refetch()} />}
              {options.data && <WhyNot day={day} today={today} config={config} reasons={list.map((item) => item.reason ?? null)} nightly={nightly} />}
              {!nightly && coming.length > 0 && (
                <>
                  <TimeGrid options={coming} resourceId={resourceId} chosen={start} timeZone={config.timezone} onChoose={(value) => change(() => setStart(value))} />
                  <p className="text-[13px] text-ink-3">{t('bookings.crossed')}</p>
                </>
              )}
            </div>
          </Card>

          <Card title={t('bookings.customer')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('bookings.name')} errors={tried ? missing.name : []}>
                {(props) => <input {...props} autoComplete="off" maxLength={200} value={person.name} onChange={(event) => setPerson({ ...person, name: event.target.value })} />}
              </Field>
              <Field label={t('bookings.phone')} errors={tried ? missing.phone : []}>
                {(props) => <input {...props} type="tel" autoComplete="off" maxLength={32} placeholder="+92 300 1234567" value={person.phone} onChange={(event) => setPerson({ ...person, phone: event.target.value })} />}
              </Field>
              <Field label={t('bookings.email')} aside={needsEmail ? undefined : t('common.optional')} errors={tried ? missing.email : []}>
                {(props) => <input {...props} type="email" autoComplete="off" maxLength={320} value={person.email} onChange={(event) => setPerson({ ...person, email: event.target.value })} />}
              </Field>
              {(rules.custom_fields ?? []).map((field) => (
                <Field key={field.key} label={field.label} aside={field.required === false ? t('common.optional') : undefined} errors={tried && missingDetails.includes(field.key) ? [t('bookings.detailMissing')] : []}>
                  {(props) => <input {...props} maxLength={200} value={details[field.key] ?? ''} onChange={(event) => setDetails({ ...details, [field.key]: event.target.value })} />}
                </Field>
              ))}
              <Field label={t('bookings.notes')} aside={t('common.optional')} className="sm:col-span-2">
                {(props) => <textarea {...props} rows={2} maxLength={1000} value={person.notes} onChange={(event) => setPerson({ ...person, notes: event.target.value })} />}
              </Field>
            </div>
          </Card>
        </div>

        <section aria-label={t('bookings.lands')} className="min-w-0 space-y-5 rounded-3xl border border-line bg-surface p-5 sm:p-6 xl:sticky xl:top-6">
          <div>
            <h2 className="text-[22px]">{t('bookings.lands')}</h2>
            <p className="text-ink-2">{nightly ? t('bookings.landsNights') : t('bookings.landsDetail')}</p>
          </div>
          <Landing
            profileId={id}
            config={config}
            day={day}
            resources={fitting.length > 0 ? fitting : resources}
            near={coming[0]?.starts_at}
            spot={
              spot && {
                resourceId: spot.resourceId,
                startsAt: spot.option.starts_at,
                endsAt: spot.option.ends_at,
                label: [who.split(' ')[0], !nightly && formatClock(spot.option.starts_at, config.timezone)].filter(Boolean).join(' '),
              }
            }
          />
          <div aria-live="polite">
            {spot ? (
              <>
                <p className="font-display text-[21px] leading-snug font-bold">
                  {nightly ? t('bookings.sumNight', { who, day: formatDay(day) }) : t('bookings.sum', { who, day: formatDay(day), time: formatClock(spot.option.starts_at, config.timezone) })}
                </p>
                <p className="mt-1 text-ink-2">
                  {nightly
                    ? t('bookings.sumStay', { whom: resourceName(config, spot.resourceId), length: tn('bookings.nights', nights) })
                    : t('bookings.sumWith', { what, whom: resourceName(config, spot.resourceId), length: tn('bookings.minutes', lengthOf(config, serviceId)) })}
                </p>
              </>
            ) : (
              <p className="font-display text-[21px] leading-snug font-bold">{nightly ? t('bookings.pickRoom') : t('bookings.pickTime')}</p>
            )}
          </div>
          {book.isError && (
            <Notice title={justTaken ? t('bookings.justTaken') : undefined}>{justTaken ? t('bookings.justTakenDetail') : errorText(book.error)}</Notice>
          )}
          <Button type="submit" size="lg" disabled={!spot} loading={book.isPending}>
            {book.isPending ? t('bookings.booking') : t('bookings.bookIt')}
          </Button>
        </section>
      </form>
    </>
  )
}

/** Why a day offers nothing, in words the person can act on. */
function WhyNot({ day, today, config, reasons, nightly }: { day: string; today: string; config: Config; reasons: (string | null)[]; nightly: boolean }) {
  if (reasons.some((reason) => reason === null)) return null
  const says = (reason: string) => reasons.includes(reason)
  const words =
    day < today || says('too_soon')
      ? t('bookings.passed')
      : !nightly && openRanges(config, day).length === 0
        ? t('bookings.closedAllDay')
        : says('party_size')
          ? t('bookings.tooBig')
          : says('too_far_ahead')
            ? t('bookings.notTaken')
            : nightly
              ? t('bookings.stayFull')
              : t('bookings.noTimes')
  return <p className="font-semibold text-ink-2">{words}</p>
}

/** The next three days the business takes visits (or guests). */
function openDays(config: Config, today: string): string[] {
  const days: string[] = []
  for (let ahead = 0; days.length < 3 && ahead < 14; ahead += 1) {
    const day = addDays(today, ahead)
    if (byNight(config) || openRanges(config, day).length > 0) days.push(day)
  }
  return days
}
