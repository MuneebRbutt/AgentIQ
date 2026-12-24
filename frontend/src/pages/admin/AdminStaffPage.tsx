import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useSearchParams } from 'react-router'

import type { Staff } from '../../api/admin'
import { adminApi } from '../../api/admin-client'
import { ApiError, unwrap, type Schemas } from '../../api/client'
import { BackLink, Button, Card, Field, Notice, PageHeader, cx, useToast } from '../../components/ui'
import { t, tn } from '../../i18n'
import { isEmail } from '../../lib/contact'
import { formatRelative, formatTime } from '../../lib/format'
import { MIN_PASSWORD } from '../../lib/platform'
import { errorText } from '../../lib/status'
import { useWide } from '../../lib/useWide'
import { inBusiness, useBusiness } from './business-context'
import { PasswordField } from './PasswordField'
import { StaffBadge } from './StaffBadge'

/** The people of one business who log in: who may, who is locked out, and one more. */
export function AdminStaffPage() {
  const business = useBusiness()
  const [params, setParams] = useSearchParams()
  const wide = useWide()
  const people = business.operators
  // Beside the list one person is always open; under a row only when it was pressed.
  const open = people.find((person) => person.id === params.get('who')) ?? (wide ? people[0] : undefined)
  const choose = (id: string | null) => setParams(id ? { who: id } : {}, { replace: true, preventScrollReset: true })

  return (
    <>
      <PageHeader back={<BackLink to={inBusiness(business.id)}>{business.name}</BackLink>} title={t('admin.staff.title')} description={t('admin.staff.detail', { name: business.name })} />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-5">
          {people.length > 0 && (
            <ul aria-label={t('admin.staff.title')} className="overflow-hidden rounded-2xl border border-line bg-surface">
              {people.map((person) => {
                const on = person.id === open?.id
                return (
                  <li key={person.id} className="border-b border-line last:border-b-0">
                    <button
                      type="button"
                      aria-expanded={wide ? undefined : on}
                      aria-pressed={wide ? on : undefined}
                      onClick={() => choose(on && !wide ? null : person.id)}
                      className={cx('flex min-h-[68px] w-full flex-wrap items-center gap-x-4 gap-y-1.5 px-5 py-3 text-start -outline-offset-3', on ? 'bg-brand-soft' : 'hover:bg-surface-2')}
                    >
                      <span className="min-w-0 flex-[1_1_220px]">
                        <strong className="block">{person.full_name}</strong>
                        <span className="block text-[13.5px] break-all text-ink-2">{person.email}</span>
                      </span>
                      <StaffBadge person={person} />
                    </button>
                    {!wide && on && (
                      <div className="border-t border-line bg-surface-2 p-5">
                        <Person key={person.id} person={person} business={business.name} />
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
          <AddPerson businessId={business.id} onAdded={(person) => choose(person.id)} />
        </div>
        {wide && open && (
          <section aria-label={t('admin.staff.chosen')} className="sticky top-6 rounded-3xl border border-line bg-surface-2 p-6">
            <Person key={open.id} person={open} business={business.name} />
          </section>
        )}
      </div>
    </>
  )
}

type Change = Schemas['OperatorUpdate']

/** One person, drawn as the way to the dashboard: open, or closed and why. */
function Person({ person, business }: { person: Staff; business: string }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [resetting, setResetting] = useState(false)
  const [password, setPassword] = useState('')
  const [tried, setTried] = useState(false)
  const name = person.full_name
  const update = useMutation({
    mutationFn: (change: Change) => unwrap(adminApi.PATCH('/api/v1/admin/operators/{operator_id}', { params: { path: { operator_id: person.id } }, body: change })),
    onSuccess: async (_, change) => {
      await queryClient.invalidateQueries({ queryKey: ['admin'] })
      if (change.password) {
        toast.success(t('admin.staff.passwordSet', { name }))
        setResetting(false)
        setPassword('')
        setTried(false)
      } else if (change.unlock) toast.success(t('admin.staff.unlocked', { name }))
      else toast.success(t(change.is_active ? 'admin.staff.nowOn' : 'admin.staff.nowOff', { name }))
    },
  })
  const open = person.is_active && !person.locked_until
  const story = open ? t('admin.staff.openStory', { name: business }) : !person.is_active ? t('admin.staff.offStory') : t('admin.staff.lockedStory', { time: formatTime(person.locked_until) })
  const act = (change: Change, label: string, primary = false): ReactNode => (
    <Button variant={primary ? 'primary' : 'secondary'} disabled={update.isPending} onClick={() => update.mutate(change)}>
      {label}
    </Button>
  )

  function submit(event: FormEvent) {
    event.preventDefault()
    setTried(true)
    if (password.length >= MIN_PASSWORD) update.mutate({ password, unlock: false })
  }

  return (
    <div className="space-y-[18px]">
      <div>
        <h2 className="text-[22px] break-words">{name}</h2>
        <p className="text-ink-2">{person.last_login_at ? t('admin.staff.lastLogin', { when: formatRelative(person.last_login_at) }) : t('admin.staff.never')}</p>
      </div>
      <div aria-hidden className="flex items-center gap-2.5 text-sm font-bold text-white">
        <span className="rounded-[14px] bg-night px-4 py-3">{t('admin.staff.person')}</span>
        <span className="h-2 flex-1 overflow-hidden rounded-full bg-line-strong">
          <span className="block h-full bg-mood-happy transition-[width] duration-500" style={{ width: open ? '100%' : '0%' }} />
        </span>
        <span className="rounded-[14px] bg-night px-4 py-3">{t('admin.staff.dashboard')}</span>
      </div>
      <div role="status">
        <strong>{open ? t('admin.staff.open') : t('admin.staff.closed')}</strong>
        <p className="text-ink-2">{story}</p>
      </div>
      {update.isError && <Notice>{errorText(update.error)}</Notice>}
      <div className="flex flex-wrap gap-2">
        {!person.is_active && act({ is_active: true, unlock: false }, t('admin.staff.turnOn'), true)}
        {person.is_active && person.locked_until && act({ unlock: true }, t('admin.staff.unlock'), true)}
        {person.is_active && act({ is_active: false, unlock: false }, t('admin.staff.turnOff'))}
      </div>
      <div className="border-t border-line pt-4">
        {resetting ? (
          <form noValidate onSubmit={submit} className="space-y-3.5">
            <PasswordField label={t('admin.staff.newPassword')} hint={t('admin.staff.passwordHint')} errors={tried && password.length < MIN_PASSWORD ? [t('admin.add.shortPassword')] : []} value={password} onChange={setPassword} />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" loading={update.isPending}>
                {t('admin.staff.setPassword')}
              </Button>
              <Button variant="ghost" onClick={() => setResetting(false)}>
                {t('common.cancel')}
              </Button>
            </div>
          </form>
        ) : (
          <button type="button" onClick={() => setResetting(true)} className="min-h-11 font-semibold text-link underline-offset-4 hover:underline">
            {t('admin.staff.forgot')}
          </button>
        )}
      </div>
    </div>
  )
}

const EMPTY = { full_name: '', email: '', password: '' }

function AddPerson({ businessId, onAdded }: { businessId: string; onAdded: (person: Staff) => void }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [form, setForm] = useState(EMPTY)
  const [tried, setTried] = useState(false)
  const set = (change: Partial<typeof EMPTY>) => setForm((all) => ({ ...all, ...change }))
  const add = useMutation({
    mutationFn: () =>
      unwrap(
        adminApi.POST('/api/v1/admin/businesses/{business_id}/operators', {
          params: { path: { business_id: businessId } },
          body: { full_name: form.full_name.trim(), email: form.email.trim(), password: form.password },
        }),
      ),
    onSuccess: async (person) => {
      await queryClient.invalidateQueries({ queryKey: ['admin'] })
      toast.success(t('admin.staff.added', { name: person.full_name }))
      setForm(EMPTY)
      setTried(false)
      onAdded(person)
    },
  })
  const taken = add.error instanceof ApiError && add.error.status === 409
  const left = MIN_PASSWORD - form.password.length
  function changeEmail(email: string) {
    set({ email })
    add.reset()
  }
  const good = form.full_name.trim() && isEmail(form.email) && left <= 0

  function submit(event: FormEvent) {
    event.preventDefault()
    setTried(true)
    if (good) add.mutate()
  }

  return (
    <Card title={t('admin.staff.add')}>
      <form noValidate onSubmit={submit} className="space-y-4">
        {add.isError && !taken && <Notice>{errorText(add.error)}</Notice>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('admin.staff.name')} errors={tried && !form.full_name.trim() ? [t('admin.staff.nameMissing')] : []}>
            {(props) => <input {...props} maxLength={200} autoComplete="off" value={form.full_name} onChange={(event) => set({ full_name: event.target.value })} />}
          </Field>
          <Field label={t('account.email')} errors={taken ? [t('admin.add.emailTaken')] : tried && !isEmail(form.email) ? [form.email.trim() ? t('account.emailInvalid') : t('admin.add.missingEmail')] : []}>
            {(props) => <input {...props} type="email" maxLength={320} autoComplete="off" value={form.email} onChange={(event) => changeEmail(event.target.value)} />}
          </Field>
        </div>
        <PasswordField label={t('admin.staff.password')} hint={left > 0 ? tn('admin.staff.left', left) : t('admin.staff.enough')} errors={tried && left > 0 ? [t('admin.add.shortPassword')] : []} value={form.password} onChange={(password) => set({ password })} />
        <Button type="submit" loading={add.isPending}>
          {t('admin.staff.addPerson')}
        </Button>
      </form>
    </Card>
  )
}
