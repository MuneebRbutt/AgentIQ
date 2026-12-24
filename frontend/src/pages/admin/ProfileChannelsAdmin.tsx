import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AtSign, Mail, Phone, Plus, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'

import { adminApi } from '../../api/admin-client'
import { unwrap } from '../../api/client'
import { Badge, Button, Card, ConfirmDialog, CopyField, EmptyState, ErrorState, Field, IconButton, Loading, Notice, useToast } from '../../components/ui'
import { formatRelative } from '../../lib/format'
import { errorText } from '../../lib/status'

type ProfileRef = { id: string; domain: string }

/** Assigns the phone numbers and email addresses that reach one business profile, with the
 * Twilio and mailbox details to set up (FR-02-01/02/03, ADR-0010, ADR-0011). Admin console
 * only: business owners see the result read-only (ADR-0015). */
export function ProfileChannelsAdmin({ profile }: { profile: ProfileRef }) {
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <PhoneSection profile={profile} />
      <EmailSection profile={profile} />
    </div>
  )
}

type Connected = { id: string; created_at: string; label: string }

/** Adds and removes the numbers or addresses that reach the profile. */
function ConnectedList({
  title,
  description,
  icon,
  fieldLabel,
  fieldHint,
  inputType,
  placeholder,
  addLabel,
  emptyText,
  items,
  loading,
  error,
  onRetry,
  onAdd,
  onRemove,
  children,
}: {
  title: string
  description: string
  icon: ReactNode
  fieldLabel: string
  fieldHint: string
  inputType: 'tel' | 'email'
  placeholder: string
  addLabel: string
  emptyText: string
  items: Connected[] | undefined
  loading: boolean
  error: unknown
  onRetry: () => void
  onAdd: (value: string) => Promise<unknown>
  onRemove: (id: string) => Promise<unknown>
  children?: ReactNode
}) {
  const toast = useToast()
  const [value, setValue] = useState('')
  const [removing, setRemoving] = useState<Connected | null>(null)
  const add = useMutation({
    mutationFn: onAdd,
    onSuccess: () => {
      toast.success(`${value.trim()} connected`, 'The business\'s assistant answers it from now on.')
      setValue('')
    },
  })
  const remove = useMutation({
    mutationFn: onRemove,
    onSuccess: () => {
      toast.success(`${removing?.label ?? 'It'} removed`)
      setRemoving(null)
    },
  })

  return (
    <Card title={title} description={description}>
      <form
        className="flex flex-wrap items-start gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (value.trim()) add.mutate(value.trim())
        }}
      >
        <Field label={fieldLabel} hint={fieldHint} className="min-w-56 flex-1">
          {(props) => <input {...props} type={inputType} value={value} placeholder={placeholder} onChange={(e) => setValue(e.target.value)} />}
        </Field>
        <Button type="submit" className="mt-[1.6rem]" loading={add.isPending} disabled={!value.trim()} icon={<Plus aria-hidden className="size-4" />}>
          {add.isPending ? 'Adding…' : addLabel}
        </Button>
      </form>
      {add.isError && <Notice className="mt-3">{errorText(add.error)}</Notice>}
      {remove.isError && <Notice className="mt-3">{errorText(remove.error)}</Notice>}
      <div className="mt-4">
        {loading && <Loading rows={1} />}
        {error != null && <ErrorState error={error} onRetry={onRetry} />}
        {items?.length === 0 && (
          <div className="rounded-lg border border-dashed border-line-strong">
            <EmptyState compact icon={icon} title={emptyText} />
          </div>
        )}
        {items && items.length > 0 && (
          <ul className="divide-y divide-line rounded-lg border border-line">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-3 px-3 py-2.5">
                <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-brand-soft text-brand-ink dark:text-brand [&>svg]:size-4">
                  {icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-ink">{item.label}</span>
                  <span className="text-xs text-ink-3">Added {formatRelative(item.created_at)}</span>
                </span>
                <Badge tone="good">Live</Badge>
                <IconButton size="sm" label={`Remove ${item.label}`} onClick={() => setRemoving(item)}>
                  <Trash2 aria-hidden className="size-4" />
                </IconButton>
              </li>
            ))}
          </ul>
        )}
      </div>
      {children}
      <ConfirmDialog
        open={removing !== null}
        title={`Remove ${removing?.label ?? ''}?`}
        description="Customers who use it stop reaching this business's assistant. You can add it again later."
        confirmLabel="Remove"
        busy={remove.isPending}
        onConfirm={() => removing && remove.mutate(removing.id)}
        onCancel={() => setRemoving(null)}
      />
    </Card>
  )
}

function PhoneSection({ profile }: { profile: ProfileRef }) {
  const queryClient = useQueryClient()
  const key = ['admin', 'phone-numbers', profile.id]
  const path = { params: { path: { profile_id: profile.id } } }
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin'] })

  const setup = useQuery({
    queryKey: key,
    queryFn: () => unwrap(adminApi.GET('/api/v1/admin/profiles/{profile_id}/phone-numbers', path)),
  })

  return (
    <ConnectedList
      title="Phone numbers"
      description="Calls and text messages to these numbers are answered by this profile's assistant."
      icon={<Phone />}
      fieldLabel="Twilio number"
      fieldHint="Buy a number with voice and SMS in the Twilio console. Include the country code, e.g. +14155550123."
      inputType="tel"
      placeholder="+14155550123"
      addLabel="Add number"
      emptyText="No numbers yet."
      items={setup.data?.numbers.map((n) => ({ id: n.id, created_at: n.created_at, label: n.number }))}
      loading={setup.isPending}
      error={setup.error}
      onRetry={() => void setup.refetch()}
      onAdd={async (number) => {
        await unwrap(adminApi.POST('/api/v1/admin/profiles/{profile_id}/phone-numbers', { ...path, body: { number } }))
        await refresh()
      }}
      onRemove={async (numberId) => {
        await unwrap(
          adminApi.DELETE('/api/v1/admin/profiles/{profile_id}/phone-numbers/{number_id}', {
            params: { path: { profile_id: profile.id, number_id: numberId } },
          }),
        )
        await refresh()
      }}
    >
      {setup.data && (
        <div className="mt-6 border-t border-line pt-5">
          <div className="mb-3 flex items-center gap-2">
            <h3 className="text-[13px] font-semibold text-ink">Twilio settings for each number</h3>
            {setup.data.signatures_checked ? (
              <Badge tone="good" icon={<ShieldCheck aria-hidden className="size-3" />}>
                Requests verified
              </Badge>
            ) : (
              <Badge tone="warn" icon={<ShieldAlert aria-hidden className="size-3" />}>
                Not verified
              </Badge>
            )}
          </div>
          {!setup.data.signatures_checked && (
            <Notice tone="warn" className="mb-4" title="Calls and messages are refused for now">
              Set TWILIO_AUTH_TOKEN in the server&apos;s .env so it can check that requests really come from Twilio.
            </Notice>
          )}
          <p className="mb-4 text-[13px] text-ink-2">In the Twilio console, open each number and paste these into its voice and messaging settings (HTTP POST).</p>
          <div className="space-y-3">
            <CopyField label="A call comes in" value={setup.data.incoming_webhook_url} />
            <CopyField label="Call status changes" value={setup.data.status_callback_url} />
            <CopyField label="A message comes in" value={setup.data.sms_webhook_url} />
          </div>
        </div>
      )}
    </ConnectedList>
  )
}

function EmailSection({ profile }: { profile: ProfileRef }) {
  const queryClient = useQueryClient()
  const key = ['admin', 'email-addresses', profile.id]
  const path = { params: { path: { profile_id: profile.id } } }
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin'] })

  const setup = useQuery({
    queryKey: key,
    queryFn: () => unwrap(adminApi.GET('/api/v1/admin/profiles/{profile_id}/email-addresses', path)),
  })
  const mailbox = setup.data?.mailbox_address
  const [name, domain] = mailbox ? mailbox.split('@') : ['name', 'gmail.com']

  return (
    <ConnectedList
      title="Email addresses"
      description="Emails to these addresses are answered by this profile's assistant, from the same address and in the same thread."
      icon={<Mail />}
      fieldLabel="Email address"
      fieldHint={`An address that arrives in the server's mailbox, e.g. ${name}+${profile.domain}@${domain}`}
      inputType="email"
      placeholder={`${name}+${profile.domain}@${domain}`}
      addLabel="Add address"
      emptyText="No addresses yet."
      items={setup.data?.addresses.map((a) => ({ id: a.id, created_at: a.created_at, label: a.address }))}
      loading={setup.isPending}
      error={setup.error}
      onRetry={() => void setup.refetch()}
      onAdd={async (address) => {
        await unwrap(adminApi.POST('/api/v1/admin/profiles/{profile_id}/email-addresses', { ...path, body: { address } }))
        await refresh()
      }}
      onRemove={async (addressId) => {
        await unwrap(
          adminApi.DELETE('/api/v1/admin/profiles/{profile_id}/email-addresses/{address_id}', {
            params: { path: { profile_id: profile.id, address_id: addressId } },
          }),
        )
        await refresh()
      }}
    >
      {setup.data && (
        <div className="mt-6 border-t border-line pt-5">
          {setup.data.inbound_enabled ? (
            <p className="flex items-center gap-2 text-[13px] text-ink-2">
              <AtSign aria-hidden className="size-4 text-good" />
              Reading the mailbox {mailbox ?? ''} and replying from it.
            </p>
          ) : (
            <Notice title="Emails aren't read yet" tone="info">
              Set IMAP_HOST, IMAP_USERNAME, IMAP_PASSWORD and SMTP_HOST in the server&apos;s .env so it can read the mailbox and send replies.
            </Notice>
          )}
        </div>
      )}
    </ConnectedList>
  )
}
