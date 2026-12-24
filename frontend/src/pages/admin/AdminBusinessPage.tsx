import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Store, UserPlus } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router'

import { adminApi } from '../../api/admin-client'
import { unwrap } from '../../api/client'
import { DomainIcon } from '../../components/DomainIcon'
import { Badge, Button, Card, EmptyState, ErrorState, Field, Loading, Modal, Notice, PageHeader, TD, Table, useToast } from '../../components/ui'
import { formatRelative, humanize } from '../../lib/format'
import { errorText } from '../../lib/status'
import { ProfileChannelsAdmin } from './ProfileChannelsAdmin'

/** One business: its operator accounts and, per profile, the channels that reach it. */
export function AdminBusinessPage() {
  const { businessId = '' } = useParams()
  const queryClient = useQueryClient()
  const toast = useToast()
  const [adding, setAdding] = useState(false)
  const business = useQuery({
    queryKey: ['admin', 'business', businessId],
    queryFn: () => unwrap(adminApi.GET('/api/v1/admin/businesses/{business_id}', { params: { path: { business_id: businessId } } })),
  })
  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: { is_active?: boolean; unlock?: boolean } }) =>
      unwrap(
        adminApi.PATCH('/api/v1/admin/operators/{operator_id}', {
          params: { path: { operator_id: id } },
          body: { unlock: body.unlock ?? false, is_active: body.is_active ?? null },
        }),
      ),
    onSuccess: async (operator) => {
      await queryClient.invalidateQueries({ queryKey: ['admin'] })
      toast.success(`${operator.full_name} ${operator.is_active ? 'can log in' : 'is deactivated'}`)
    },
  })

  return (
    <>
      <Link to="/admin/businesses" className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-ink-3 hover:text-ink">
        <ArrowLeft aria-hidden className="size-4" />
        All businesses
      </Link>
      {business.isPending && <Loading rows={3} />}
      {business.error != null && <ErrorState error={business.error} onRetry={() => void business.refetch()} />}
      {business.data && (
        <div className="space-y-6">
          <PageHeader level={1} title={business.data.name} description={`On AgentIQ since ${formatRelative(business.data.created_at)}.`} />
          {update.isError && <Notice>{errorText(update.error)}</Notice>}
          <Card
            title="Operator accounts"
            description="People from this business who log in to the operator dashboard."
            actions={
              <Button variant="secondary" size="sm" icon={<UserPlus aria-hidden className="size-4" />} onClick={() => setAdding(true)}>
                Add operator
              </Button>
            }
            flush
          >
            <Table label="Operator accounts" head={['Name', 'Email', 'Last login', 'Status', '']}>
              {business.data.operators.map((operator) => (
                <tr key={operator.id}>
                  <td className={TD}>{operator.full_name}</td>
                  <td className={TD}>{operator.email}</td>
                  <td className={TD}>{operator.last_login_at ? formatRelative(operator.last_login_at) : 'Never'}</td>
                  <td className={TD}>{operator.is_active ? <Badge tone="good">Active</Badge> : <Badge>Deactivated</Badge>}</td>
                  <td className={TD}>
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => update.mutate({ id: operator.id, body: { unlock: true } })}>
                        Unlock
                      </Button>
                      <Button
                        size="sm"
                        variant={operator.is_active ? 'ghost' : 'secondary'}
                        onClick={() => update.mutate({ id: operator.id, body: { is_active: !operator.is_active } })}
                      >
                        {operator.is_active ? 'Deactivate' : 'Reactivate'}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </Table>
          </Card>

          <section aria-labelledby="profiles-heading" className="space-y-4">
            <h2 id="profiles-heading" className="text-lg font-semibold text-ink">
              Business profiles and their channels
            </h2>
            {business.data.profiles.length === 0 && (
              <EmptyState icon={<Store />} title="No business profiles yet">
                The owner creates profiles from the operator dashboard. Assign their phone numbers and email addresses here once they do.
              </EmptyState>
            )}
            {business.data.profiles.map((profile) => (
              <div key={profile.id} className="space-y-3">
                <h3 className="flex items-center gap-2 text-[15px] font-semibold text-ink">
                  <DomainIcon domain={profile.domain} />
                  {profile.name}
                  <Badge>{humanize(profile.domain)}</Badge>
                </h3>
                <ProfileChannelsAdmin profile={profile} />
              </div>
            ))}
          </section>
          <AddOperatorDialog businessId={businessId} open={adding} onClose={() => setAdding(false)} />
        </div>
      )}
    </>
  )
}

function AddOperatorDialog({ businessId, open, onClose }: { businessId: string; open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [form, setForm] = useState({ full_name: '', email: '', password: '' })
  const add = useMutation({
    mutationFn: () =>
      unwrap(adminApi.POST('/api/v1/admin/businesses/{business_id}/operators', { params: { path: { business_id: businessId } }, body: form })),
    onSuccess: async (operator) => {
      await queryClient.invalidateQueries({ queryKey: ['admin'] })
      toast.success(`${operator.full_name} added`, 'Give them their temporary password.')
      setForm({ full_name: '', email: '', password: '' })
      onClose()
    },
  })
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const submit = (e: FormEvent) => {
    e.preventDefault()
    add.mutate()
  }
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add an operator"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="add-operator" loading={add.isPending} disabled={!form.full_name.trim() || !form.email.trim() || !form.password}>
            Add operator
          </Button>
        </>
      }
    >
      <form id="add-operator" onSubmit={submit} className="space-y-4">
        {add.isError && <Notice>{errorText(add.error)}</Notice>}
        <Field label="Name">{(props) => <input {...props} value={form.full_name} onChange={set('full_name')} />}</Field>
        <Field label="Email">{(props) => <input {...props} type="email" value={form.email} onChange={set('email')} />}</Field>
        <Field label="Temporary password" hint="At least 8 characters.">
          {(props) => <input {...props} type="text" autoComplete="off" value={form.password} onChange={set('password')} />}
        </Field>
      </form>
    </Modal>
  )
}
