import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useParams } from 'react-router'

import { useEmailSetupQuery, usePhoneSetupQuery } from '../../api/admin'
import { adminApi } from '../../api/admin-client'
import { unwrap } from '../../api/client'
import { AskFirst, BackLink, Button, ButtonLink, Card, CopyField, EmptyState, ErrorState, Field, Loading, Notice, PageHeader, cx, useToast } from '../../components/ui'
import { t } from '../../i18n'
import { isEmail, isPhone } from '../../lib/contact'
import { formatRelative } from '../../lib/format'
import { errorText } from '../../lib/status'
import { inBusiness, useBusiness } from './business-context'

/** The numbers and addresses that reach one assistant, and what to paste into Twilio
 *  (FR-02-01/02/03, ADR-0010, ADR-0011). Owners only see the result (ADR-0015). */
export function AdminChannelsPage() {
  const business = useBusiness()
  const { profileId = '' } = useParams()
  const profile = business.profiles.find((item) => item.id === profileId)
  const back = <BackLink to={inBusiness(business.id)}>{business.name}</BackLink>
  if (!profile) {
    return (
      <Card flush>
        <EmptyState title={t('admin.channels.missing')} action={<ButtonLink to={inBusiness(business.id)}>{business.name}</ButtonLink>}>
          {t('notFound.detail')}
        </EmptyState>
      </Card>
    )
  }
  return (
    <>
      <PageHeader back={back} title={t('admin.channels.title')} description={t('admin.channels.detail', { name: profile.name })} />
      <Channels key={profile.id} id={profile.id} name={profile.name} />
    </>
  )
}

function Channels({ id, name }: { id: string; name: string }) {
  const queryClient = useQueryClient()
  const phone = usePhoneSetupQuery(id)
  const email = useEmailSetupQuery(id)
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin'] })

  if (phone.isError || email.isError) return <ErrorState error={phone.error ?? email.error} onRetry={() => void Promise.all([phone.refetch(), email.refetch()])} />
  if (!phone.data || !email.data) return <Loading rows={6} />
  const { numbers, signatures_checked: works } = phone.data
  const [mailbox, domain] = email.data.mailbox_address?.split('@') ?? []

  return (
    <div className="space-y-5">
      <Way number={numbers[0]?.number} name={name} works={works} />
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <div className="space-y-5">
          <Assign
            words="phone"
            type="tel"
            name={name}
            hint={t('admin.channels.phoneHint')}
            valid={isPhone}
            added={(value) => t(works ? 'admin.channels.phoneAdded' : 'admin.channels.phoneSaved', { value })}
            items={numbers.map((item) => ({ id: item.id, value: item.number, since: item.created_at }))}
            onAdd={async (number) => {
              await unwrap(adminApi.POST('/api/v1/admin/profiles/{profile_id}/phone-numbers', { params: { path: { profile_id: id } }, body: { number } }))
              await refresh()
            }}
            onRemove={async (numberId) => {
              await unwrap(adminApi.DELETE('/api/v1/admin/profiles/{profile_id}/phone-numbers/{number_id}', { params: { path: { profile_id: id, number_id: numberId } } }))
              await refresh()
            }}
          />
          <Assign
            words="email"
            type="email"
            name={name}
            description={t('admin.channels.emailDetail')}
            hint={mailbox && domain ? t('admin.channels.emailHint', { example: `${mailbox}+${slug(name)}@${domain}` }) : t('admin.channels.emailHintNone')}
            valid={isEmail}
            added={(value) => t(email.data.inbound_enabled ? 'admin.channels.emailAdded' : 'admin.channels.emailSaved', { value })}
            items={email.data.addresses.map((item) => ({ id: item.id, value: item.address, since: item.created_at }))}
            onAdd={async (address) => {
              await unwrap(adminApi.POST('/api/v1/admin/profiles/{profile_id}/email-addresses', { params: { path: { profile_id: id } }, body: { address } }))
              await refresh()
            }}
            onRemove={async (addressId) => {
              await unwrap(adminApi.DELETE('/api/v1/admin/profiles/{profile_id}/email-addresses/{address_id}', { params: { path: { profile_id: id, address_id: addressId } } }))
              await refresh()
            }}
          >
            {!email.data.inbound_enabled && <Notice tone="warn">{t('admin.channels.emailOff')}</Notice>}
          </Assign>
        </div>
        <Card title={t('admin.channels.twilio')} description={t('admin.channels.twilioDetail')}>
          <div className="space-y-4">
            {!works && <Notice tone="warn">{t('admin.channels.signatures')}</Notice>}
            <CopyField label={t('admin.channels.onCall')} value={phone.data.incoming_webhook_url} />
            <CopyField label={t('admin.channels.onStatus')} value={phone.data.status_callback_url} />
            <CopyField label={t('admin.channels.onText')} value={phone.data.sms_webhook_url} />
          </div>
        </Card>
      </div>
    </div>
  )
}

/** "Spice Garden" → "spice-garden", for an address of its own in the shared mailbox. */
function slug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'name'
}

/** The way of a call from the customer to the assistant. A stretch fills once it works. */
function Way({ number, name, works }: { number?: string; name: string; works: boolean }) {
  const say = !number ? t('admin.channels.sayOff') : works ? t('admin.channels.sayOn', { name }) : t('admin.channels.sayRefused')
  return (
    <section aria-label={t('admin.channels.way')} className="space-y-4 rounded-3xl bg-night p-6 text-white">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <Hop title={t('admin.channels.customer')} detail={t('admin.channels.customerDetail')} />
        <Wire on={Boolean(number)} />
        <Hop title={number ? <bdi dir="ltr">{number}</bdi> : t('admin.channels.noNumber')} detail={t('admin.channels.number')} />
        <Wire on={Boolean(number) && works} />
        <Hop title={name} detail={t('admin.channels.assistant')} />
      </div>
      <p role="status" className="font-bold">
        {say}
      </p>
    </section>
  )
}

function Hop({ title, detail }: { title: ReactNode; detail: string }) {
  return (
    <div className="min-w-0 rounded-2xl md:flex-[1_1_150px] bg-white/8 px-4 py-3.5">
      <strong className="block truncate">{title}</strong>
      <span className="text-[13.5px] text-white/80">{detail}</span>
    </div>
  )
}

function Wire({ on }: { on: boolean }) {
  return (
    <span aria-hidden className="flex-[1_1_40px] overflow-hidden rounded-full bg-white/20 max-md:mx-auto max-md:h-6 max-md:w-1.5 max-md:flex-none md:h-1.5">
      <span className={cx('block bg-mood-happy transition-[width,height] duration-700 ease-out max-md:w-full md:h-full', on ? 'max-md:h-full md:w-full' : 'max-md:h-0 md:w-0')} />
    </span>
  )
}

type Item = { id: string; value: string; since: string }

/** Numbers or addresses: the ones there are, one more, and taking one away. */
function Assign({
  words,
  type,
  name,
  description,
  hint,
  valid,
  added,
  items,
  onAdd,
  onRemove,
  children,
}: {
  words: 'phone' | 'email'
  type: 'tel' | 'email'
  name: string
  description?: string
  hint: string
  valid: (value: string) => boolean
  added: (value: string) => string
  items: Item[]
  onAdd: (value: string) => Promise<void>
  onRemove: (id: string) => Promise<void>
  children?: ReactNode
}) {
  const toast = useToast()
  const [adding, setAdding] = useState(false)
  const [value, setValue] = useState('')
  const [wrong, setWrong] = useState(false)
  const [removing, setRemoving] = useState<string | null>(null)
  const add = useMutation({
    mutationFn: onAdd,
    onSuccess: (_, sent) => {
      toast.success(added(sent))
      setValue('')
      setAdding(false)
    },
  })
  const remove = useMutation({
    mutationFn: (item: Item) => onRemove(item.id),
    onSuccess: (_, item) => {
      toast.success(t('admin.channels.removed', { value: item.value }))
      setRemoving(null)
    },
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    setWrong(!valid(value))
    if (valid(value)) add.mutate(value.trim())
  }

  return (
    <Card title={t(`admin.channels.${words}`)} description={description}>
      <div className="space-y-4">
        {children}
        {items.length > 0 && (
          <ul className="space-y-4">
            {items.map((item) => (
              <li key={item.id} className="border-t border-line pt-4 first:border-t-0 first:pt-0">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p dir="ltr" className={cx('font-display leading-tight font-bold break-all rtl:text-end', words === 'phone' ? 'text-[26px]' : 'text-lg')}>
                      {item.value}
                    </p>
                    <p className="text-[13px] text-ink-3">{t('admin.channels.since', { when: formatRelative(item.since) })}</p>
                  </div>
                  {removing !== item.id && (
                    <Button variant="secondary" size="sm" aria-label={t('common.removeItem', { name: item.value })} onClick={() => setRemoving(item.id)}>
                      {t('common.remove')}
                    </Button>
                  )}
                </div>
                {removing === item.id && (
                  <div className="mt-3">
                    <AskFirst title={t(`admin.channels.${words}Remove`, { value: item.value })} yes={t(`admin.channels.${words}RemoveNow`)} busy={remove.isPending} error={remove.error} onYes={() => remove.mutate(item)} onNo={() => setRemoving(null)}>
                      {t(`admin.channels.${words}RemoveDetail`, { name })}
                    </AskFirst>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        {items.length > 0 && !adding ? (
          <Button variant="secondary" onClick={() => setAdding(true)}>
            {t(`admin.channels.${words}More`)}
          </Button>
        ) : (
          <form noValidate onSubmit={submit} className="space-y-3.5">
            <Field label={t(`admin.channels.${words}Label`)} hint={hint} errors={wrong ? [t(`admin.channels.${words}Wrong`)] : add.isError ? [errorText(add.error)] : []}>
              {(props) => (
                <input
                  {...props}
                  type={type}
                  dir="ltr"
                  autoComplete="off"
                  maxLength={type === 'tel' ? 32 : 320}
                  value={value}
                  onChange={(event) => {
                    setValue(event.target.value)
                    setWrong(false)
                    add.reset()
                  }}
                />
              )}
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant={words === 'phone' ? 'primary' : 'secondary'} loading={add.isPending}>
                {t(`admin.channels.${words}Add`)}
              </Button>
              {items.length > 0 && (
                <Button variant="ghost" onClick={() => setAdding(false)}>
                  {t('common.cancel')}
                </Button>
              )}
            </div>
          </form>
        )}
      </div>
    </Card>
  )
}
