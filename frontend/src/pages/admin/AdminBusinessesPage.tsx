import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Building2, Plus } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'

import { adminApi } from '../../api/admin-client'
import { unwrap } from '../../api/client'
import { Button, Card, EmptyState, ErrorState, Field, Loading, Modal, Notice, PageHeader, TD, Table, useToast } from '../../components/ui'
import { formatDate } from '../../lib/format'
import { errorText } from '../../lib/status'

/** Every business on the platform, and onboarding a new one (ADR-0015). */
export function AdminBusinessesPage() {
  const [creating, setCreating] = useState(false)
  const businesses = useQuery({ queryKey: ['admin', 'businesses'], queryFn: () => unwrap(adminApi.GET('/api/v1/admin/businesses')) })

  const onboard = (
    <Button icon={<Plus aria-hidden className="size-4" />} onClick={() => setCreating(true)}>
      Onboard a business
    </Button>
  )
  return (
    <>
      <PageHeader level={1} title="Businesses" description="Each business gets an owner login. Its owner then sets up profiles; you assign their phone numbers and email addresses." actions={onboard} />
      {businesses.isPending && <Loading rows={3} />}
      {businesses.error != null && <ErrorState error={businesses.error} onRetry={() => void businesses.refetch()} />}
      {businesses.data?.length === 0 && <EmptyState icon={<Building2 />} title="No businesses yet" action={onboard} />}
      {businesses.data && businesses.data.length > 0 && (
        <Card flush>
          <Table label="Businesses" head={['Business', 'Since', 'Operators', 'Profiles', 'Numbers', 'Emails', 'Open escalations']}>
            {businesses.data.map((business) => (
              <tr key={business.id}>
                <td className={TD}>
                  <Link to={`/admin/businesses/${business.id}`} className="font-medium text-ink underline-offset-2 hover:underline">
                    {business.name}
                  </Link>
                </td>
                <td className={TD}>{formatDate(business.created_at)}</td>
                <td className={TD}>{business.operators}</td>
                <td className={TD}>{business.profiles}</td>
                <td className={TD}>{business.phone_numbers}</td>
                <td className={TD}>{business.email_addresses}</td>
                <td className={TD}>{business.open_escalations}</td>
              </tr>
            ))}
          </Table>
        </Card>
      )}
      <OnboardDialog open={creating} onClose={() => setCreating(false)} />
    </>
  )
}

function OnboardDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState({ name: '', owner: '', email: '', password: '' })
  const create = useMutation({
    mutationFn: () =>
      unwrap(
        adminApi.POST('/api/v1/admin/businesses', {
          body: { name: form.name, owner: { full_name: form.owner, email: form.email, password: form.password } },
        }),
      ),
    onSuccess: async (business) => {
      await queryClient.invalidateQueries({ queryKey: ['admin'] })
      toast.success(`${business.name} onboarded`, `Send ${form.email} their temporary password.`)
      setForm({ name: '', owner: '', email: '', password: '' })
      onClose()
      navigate(`/admin/businesses/${business.id}`)
    },
  })
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const submit = (e: FormEvent) => {
    e.preventDefault()
    create.mutate()
  }
  const ready = form.name.trim() && form.owner.trim() && form.email.trim() && form.password

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Onboard a business"
      description="Creates the business and its owner's login. The owner adds their own business profiles."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="onboard" loading={create.isPending} disabled={!ready}>
            Create business
          </Button>
        </>
      }
    >
      <form id="onboard" onSubmit={submit} className="space-y-4">
        {create.isError && <Notice>{errorText(create.error)}</Notice>}
        <Field label="Business name">{(props) => <input {...props} value={form.name} onChange={set('name')} placeholder="Grand Lahore Hotel" />}</Field>
        <Field label="Owner's name">{(props) => <input {...props} value={form.owner} onChange={set('owner')} />}</Field>
        <Field label="Owner's email">{(props) => <input {...props} type="email" value={form.email} onChange={set('email')} />}</Field>
        <Field label="Temporary password" hint="At least 8 characters. Give it to the owner yourself.">
          {(props) => <input {...props} type="text" autoComplete="off" value={form.password} onChange={set('password')} />}
        </Field>
      </form>
    </Modal>
  )
}
