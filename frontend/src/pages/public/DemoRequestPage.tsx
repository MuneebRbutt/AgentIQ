import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'

import { ApiError, api, unwrap, type Schemas } from '../../api/client'
import { Button, Field, LINK, Notice, choice } from '../../components/ui'
import { t } from '../../i18n'
import { toErrorMap } from '../../lib/errors'
import { errorText } from '../../lib/status'
import { BigTitle, Split } from './Split'
import { Glass } from './WaveField'

type Kind = Schemas['DemoRequestIn']['business_type']
const KINDS: Kind[] = ['clinic', 'hotel', 'restaurant', 'other']
const EMPTY = { name: '', business_name: '', contact: '', message: '', website: '' }

export function DemoRequestPage() {
  const [kind, setKind] = useState<Kind>('clinic')
  const [form, setForm] = useState(EMPTY)
  const [tried, setTried] = useState(false)
  const send = useMutation({
    mutationFn: () =>
      unwrap(api.POST('/api/v1/demo-requests', { body: { ...form, business_type: kind, message: form.message.trim() || null } })),
  })
  const refused = toErrorMap(send.error instanceof ApiError ? send.error.errors : [])

  const field = (key: keyof typeof EMPTY) => ({
    value: form[key],
    onChange: (event: { target: { value: string } }) => setForm((now) => ({ ...now, [key]: event.target.value })),
  })
  const problems = (key: 'name' | 'business_name' | 'contact') => (tried && !form[key].trim() ? [t('demo.required')] : (refused.get(key) ?? []))

  function submit(event: FormEvent) {
    event.preventDefault()
    setTried(true)
    if (form.name.trim() && form.business_name.trim() && form.contact.trim()) send.mutate()
  }

  return (
    <Split
      name={t('landing.requestDemo')}
      picture={
        <>
          <Glass depth={40} className="top-[20%] inset-s-[10%]">
            <p className="font-mono text-xs text-[#c7cde0]">{t('demo.wouldSay')}</p>
            <p className="mt-2 font-display text-2xl leading-[1.3] font-bold">
              {t('demo.greeting', { business: form.business_name.trim() || t('demo.yourBusiness'), question: t(`demo.asks.${kind}`) })}
            </p>
          </Glass>
          <Glass depth={80} className="top-[58%] inset-e-[10%]">
            <p className="font-bold">{t('demo.setUp')}</p>
          </Glass>
        </>
      }
    >
      <BigTitle em={t('demo.titleEm')} end={t('demo.titleEnd')}>
        {t('demo.title')}
      </BigTitle>
      {send.isSuccess ? (
        <Notice tone="good" title={t('demo.sent')} />
      ) : (
        <form onSubmit={submit} noValidate className="space-y-[18px]">
          <div role="group" aria-label={t('demo.kind')} className="flex flex-wrap gap-2">
            {KINDS.map((option) => (
              <button key={option} type="button" aria-pressed={kind === option} onClick={() => setKind(option)} className={choice(kind === option)}>
                {t(`demo.kinds.${option}`)}
              </button>
            ))}
          </div>
          <Field label={t('demo.name')} errors={problems('name')}>
            {(props) => <input {...props} autoComplete="name" maxLength={120} placeholder={t('demo.nameExample')} {...field('name')} />}
          </Field>
          <Field label={t('demo.business')} errors={problems('business_name')}>
            {(props) => <input {...props} autoComplete="organization" maxLength={120} placeholder={t('demo.businessExample')} {...field('business_name')} />}
          </Field>
          <Field label={t('demo.contact')} errors={problems('contact')}>
            {(props) => <input {...props} autoComplete="email" maxLength={200} placeholder={t('demo.contactExample')} {...field('contact')} />}
          </Field>
          <Field label={t('demo.message')} aside={t('common.optional')}>
            {(props) => <input {...props} maxLength={1000} placeholder={t('demo.messageExample')} {...field('message')} />}
          </Field>
          {/* Hidden from people; programs that fill in every box give themselves away. */}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -z-10 size-px opacity-0" {...field('website')} />
          {send.isError && refused.size === 0 && <Notice>{errorText(send.error)}</Notice>}
          <Button type="submit" size="lg" loading={send.isPending} className="w-full">
            {send.isPending ? t('demo.sending') : t('demo.send')}
          </Button>
        </form>
      )}
      <p className="mt-[18px] text-sm text-ink-3">
        {t('demo.already')}{' '}
        <Link to="/login" className={LINK}>
          {t('account.logIn')}
        </Link>
      </p>
    </Split>
  )
}
