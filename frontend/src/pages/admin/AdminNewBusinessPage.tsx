import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { useLocation } from 'react-router'

import { useAdminTemplateQuery } from '../../api/admin'
import { adminApi } from '../../api/admin-client'
import { ApiError, unwrap } from '../../api/client'
import { BackLink, Button, ButtonLink, Card, CopyField, ErrorState, Field, Loading, Notice, PageHeader, Steps, cx } from '../../components/ui'
import { t } from '../../i18n'
import type { Config } from '../../lib/catalog'
import { isEmail } from '../../lib/contact'
import { MIN_PASSWORD } from '../../lib/platform'
import { errorText } from '../../lib/status'
import { bringsLines, fromTemplate, type Kind } from '../../lib/templates'
import { inBusiness } from './business-context'
import { PasswordField } from './PasswordField'

const KINDS: Kind[] = ['clinic', 'hotel', 'restaurant']
type Form = { kind: Kind; name: string; owner: string; email: string; password: string }
/** What a demo request already told us, handed over in the link. */
export type NewBusinessStart = Partial<Omit<Form, 'password'>>

/** Adds a business in three steps: what it is, who owns it, and a last look. It starts with
 *  an assistant made from the example, so a number can be assigned at once (ADR-0015). */
export function AdminNewBusinessPage() {
  const start = (useLocation().state as NewBusinessStart | null) ?? {}
  const queryClient = useQueryClient()
  const [step, setStep] = useState(0)
  const [tried, setTried] = useState(false)
  const [form, setForm] = useState<Form>({ kind: 'clinic', name: '', owner: '', email: '', password: '', ...start })
  const set = (change: Partial<Form>) => setForm((all) => ({ ...all, ...change }))
  const template = useAdminTemplateQuery(form.kind)
  const create = useMutation({
    mutationFn: (example: Config) =>
      unwrap(
        adminApi.POST('/api/v1/admin/businesses', {
          body: {
            name: form.name.trim(),
            owner: { full_name: form.owner.trim(), email: form.email.trim(), password: form.password },
            profile: fromTemplate(example, form.name.trim(), Intl.DateTimeFormat().resolvedOptions().timeZone || example.timezone),
          },
        }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
    // What the server refuses (an email that is taken) is put right on the owner's step.
    onError: () => setStep(1),
  })

  const problems = {
    name: form.name.trim() ? [] : [t('admin.add.missingBusiness')],
    owner: form.owner.trim() ? [] : [t('admin.add.missingOwner')],
    email: isEmail(form.email) ? [] : [form.email.trim() ? t('account.emailInvalid') : t('admin.add.missingEmail')],
    password: form.password.length >= MIN_PASSWORD ? [] : [t('admin.add.shortPassword')],
  }
  const shown = (field: keyof typeof problems) => (tried ? problems[field] : [])
  const taken = create.error instanceof ApiError && create.error.status === 409

  function changeEmail(email: string) {
    set({ email })
    create.reset()
  }
  function next(event: FormEvent) {
    event.preventDefault()
    if (step === 1) {
      setTried(true)
      if (Object.values(problems).some((list) => list.length > 0)) return
    }
    if (step < 2) setStep(step + 1)
    else if (template.data) create.mutate(template.data)
  }

  if (create.data) return <Created id={create.data.id} assistantId={create.data.profiles[0]?.id} form={form} />
  return (
    <div className="max-w-[760px]">
      <PageHeader back={<BackLink to="/admin/businesses">{t('admin.nav.businesses')}</BackLink>} title={t('admin.add.title')} description={t('admin.add.detail')} />
      <Steps current={step} steps={(['type', 'owner', 'ready'] as const).map((key, index) => ({ label: t(`admin.add.steps.${key}`), tone: index <= step ? 'done' : 'todo' }))} />
      <Card className="mt-6">
        <form noValidate onSubmit={next} className="space-y-5 sm:p-2">
          {step === 0 && (
            <div role="radiogroup" aria-label={t('admin.add.kinds')} className="grid gap-3 sm:grid-cols-3">
              {KINDS.map((kind) => (
                <label
                  key={kind}
                  className={cx(
                    'cursor-pointer rounded-[18px] border-2 p-5 transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-link',
                    form.kind === kind ? 'border-brand bg-brand-soft' : 'border-line hover:border-line-strong',
                  )}
                >
                  <input type="radio" name="kind" className="sr-only" checked={form.kind === kind} onChange={() => set({ kind })} />
                  <span className="block font-display text-[22px] leading-tight font-bold">{t(`businesses.kind.${kind}`)}</span>
                  <span className="mt-1 block text-[13.5px] text-ink-2">{t(`admin.add.kind.${kind}`)}</span>
                </label>
              ))}
            </div>
          )}
          {step === 1 && (
            <>
              {create.isError && !taken && <Notice>{errorText(create.error)}</Notice>}
              <Field label={t('admin.add.business')} errors={shown('name')}>
                {(props) => <input {...props} maxLength={200} autoComplete="off" value={form.name} onChange={(event) => set({ name: event.target.value })} />}
              </Field>
              <Field label={t('admin.add.owner')} errors={shown('owner')}>
                {(props) => <input {...props} maxLength={200} autoComplete="off" value={form.owner} onChange={(event) => set({ owner: event.target.value })} />}
              </Field>
              <Field label={t('admin.add.email')} hint={t('admin.add.emailHint')} errors={taken ? [t('admin.add.emailTaken')] : shown('email')}>
                {(props) => <input {...props} type="email" maxLength={320} autoComplete="off" value={form.email} onChange={(event) => changeEmail(event.target.value)} />}
              </Field>
              <PasswordField label={t('admin.add.password')} hint={t('admin.add.passwordHint')} errors={shown('password')} value={form.password} onChange={(password) => set({ password })} />
            </>
          )}
          {step === 2 && (
            <>
              <h2 className="text-2xl break-words">{t('admin.add.check', { name: form.name.trim() })}</h2>
              {template.isPending && <Loading rows={3} />}
              {template.isError && <ErrorState error={template.error} onRetry={() => void template.refetch()} />}
              {template.data && (
                <>
                  <p className="font-semibold">{t('admin.add.startsWith')}</p>
                  <ul className="space-y-3">
                    {[...bringsLines(template.data), t('admin.add.login', { name: form.owner.trim(), email: form.email.trim() })].map((line) => (
                      <li key={line} className="flex gap-2.5 break-words">
                        <Check aria-hidden strokeWidth={3} className="mt-1 size-4 shrink-0 text-good" />
                        <span className="min-w-0">{line}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
          <div className="flex justify-end gap-2 pt-1">
            {step > 0 && (
              <Button variant="secondary" disabled={create.isPending} onClick={() => setStep(step - 1)}>
                {t('admin.add.back')}
              </Button>
            )}
            <Button type="submit" loading={create.isPending} disabled={step === 2 && !template.data}>
              {step < 2 ? t('admin.add.next') : create.isPending ? t('admin.add.creating') : t('admin.add.create')}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}

/** The owner's login, once: the server keeps only a hash of the password. */
function Created({ id, assistantId, form }: { id: string; assistantId?: string; form: Form }) {
  return (
    <div className="max-w-[760px]">
      <PageHeader back={<BackLink to="/admin/businesses">{t('admin.nav.businesses')}</BackLink>} title={t('admin.add.created', { name: form.name.trim() })} description={t('admin.add.createdDetail', { owner: form.owner.trim() })} />
      <Card>
        <div role="status" className="space-y-4 sm:p-2">
          <CopyField label={t('admin.add.address')} value={`${window.location.origin}/login`} />
          <CopyField label={t('account.email')} value={form.email.trim()} />
          <CopyField label={t('account.password')} value={form.password} />
          <div className="flex flex-wrap gap-2 pt-2">
            {assistantId && <ButtonLink to={inBusiness(id, 'channels', assistantId)}>{t('admin.add.assign')}</ButtonLink>}
            <ButtonLink variant="secondary" to={inBusiness(id)}>
              {t('admin.add.openIt')}
            </ButtonLink>
          </div>
        </div>
      </Card>
    </div>
  )
}
