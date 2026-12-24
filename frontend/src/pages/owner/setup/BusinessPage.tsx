import { useMemo, useState } from 'react'

import { Card } from '../../../components/ui'
import { locale, t } from '../../../i18n'
import { price } from '../../../lib/catalog'
import { clock, minutesOf } from '../../../lib/days'
import { useNow } from '../../../lib/useNow'
import { useProfileDraft } from '../../../lib/useProfileDraft'
import { useProfile } from '../profile-context'
import { SelectField, TextField } from './fields'
import { PreviewTitle, SetupPage, Talk } from './SetupPage'

type Asked = 'name' | 'description' | 'address' | 'phone' | 'email' | 'website' | 'currency'

/** "Karachi (Asia)": the city first, so typing its name finds it in the list. */
function zoneLabel(zone: string): string {
  const [area, ...city] = zone.split('/')
  return city.length ? `${city.join(', ').replaceAll('_', ' ')} (${area.replaceAll('_', ' ')})` : zone
}

const DOMAINS = ['clinic', 'hotel', 'restaurant'] as const

/** Who the business is and how to reach it (FR-08-04). */
export function BusinessPage() {
  const form = useProfileDraft(useProfile())
  const { draft } = form
  const [asked, setAsked] = useState<Asked>('address')
  const now = useNow(30_000)
  const zones = useMemo(() => [...new Set([...Intl.supportedValuesOf('timeZone'), draft.timezone])].map((value) => ({ value, label: zoneLabel(value) })).sort((a, b) => a.label.localeCompare(b.label)), [draft.timezone])
  const currencies = useMemo(() => {
    const names = new Intl.DisplayNames(locale, { type: 'currency' })
    return [...new Set([...Intl.supportedValuesOf('currency'), draft.currency ?? 'PKR'])].map((value) => ({ value, label: `${value}, ${names.of(value)}` }))
  }, [draft.currency])

  const priced = draft.services.find((service) => service.price != null) ?? draft.services[0]
  const value = asked === 'currency' ? price(draft, priced.price) : asked === 'name' || asked === 'description' ? draft[asked] : draft.contact?.[asked]
  const talk = {
    ask: t(`setup.business.ask.${asked}`, { service: priced.name }),
    reply: value ? t(`setup.business.reply.${asked}`, { value }) : t('setup.noInfo'),
  }
  const follow = (field: Asked) => () => setAsked(field)

  return (
    <SetupPage
      page="business"
      form={form}
      preview={
        <>
          <PreviewTitle title={t('setup.gets')}>{t('setup.business.getsDetail')}</PreviewTitle>
          <Talk {...talk} />
          {!value && <p className="text-sm font-semibold text-ink-2">{t('setup.business.empty')}</p>}
        </>
      }
    >
      <Card title={t('setup.business.about')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField path={['name']} label={t('setup.business.name')} maxLength={200} onFocus={follow('name')} className="sm:col-span-2" />
          <TextField path={['description']} label={t('setup.business.what')} rows={3} maxLength={2000} optional onFocus={follow('description')} className="sm:col-span-2" />
          <SelectField path={['domain']} label={t('setup.business.kind')} options={DOMAINS.map((kind) => ({ value: kind, label: t(`businesses.kind.${kind}`) }))} />
          <SelectField path={['currency']} label={t('setup.business.currency')} options={currencies} onFocus={follow('currency')} />
          <SelectField
            path={['timezone']}
            label={t('setup.business.timezone')}
            hint={t('setup.business.timeThere', { time: clock(minutesOf(now, draft.timezone)) })}
            options={zones}
            className="sm:col-span-2"
          />
        </div>
      </Card>
      <Card title={t('setup.business.find')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField path={['contact', 'address']} label={t('setup.business.address')} maxLength={500} optional onFocus={follow('address')} className="sm:col-span-2" />
          <TextField path={['contact', 'phone']} label={t('setup.business.phone')} type="tel" optional onFocus={follow('phone')} />
          <TextField path={['contact', 'email']} label={t('setup.business.email')} type="email" optional onFocus={follow('email')} />
          <TextField path={['contact', 'website']} label={t('setup.business.website')} type="url" maxLength={300} optional onFocus={follow('website')} className="sm:col-span-2" />
        </div>
      </Card>
    </SetupPage>
  )
}
