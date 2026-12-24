import { useState } from 'react'
import type { FormEvent } from 'react'

import { Button, Field, Notice, cx } from '../../components/ui'
import { t } from '../../i18n'
import { errorText } from '../../lib/status'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function emailProblem(value: string): string[] {
  if (!value) return [t('account.emailMissing')]
  return EMAIL.test(value) ? [] : [t('account.emailInvalid')]
}

/** Email and password, for owners and for the AgentIQ team. The API answers every failure
 *  with the same words, so nobody learns which emails exist (FR-01-03). */
export function LoginForm({ login, notice }: { login: (email: string, password: string) => Promise<void>; notice: string | null }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [reveal, setReveal] = useState(false)
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const emailErrors = tried ? emailProblem(email.trim()) : []
  const passwordErrors = tried && !password ? [t('account.passwordMissing')] : []

  async function submit(event: FormEvent) {
    event.preventDefault()
    setTried(true)
    if (emailProblem(email.trim()).length > 0 || !password) return
    setBusy(true)
    setError(null)
    try {
      await login(email.trim(), password)
    } catch (problem) {
      setError(errorText(problem))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-[18px]">
      {notice && !error && <Notice tone="info">{notice}</Notice>}
      {error && <Notice>{error}</Notice>}
      <Field label={t('account.email')} errors={emailErrors}>
        {(props) => <input {...props} type="email" autoComplete="username" value={email} placeholder={t('login.emailExample')} onChange={(e) => setEmail(e.target.value)} />}
      </Field>
      <Field label={t('account.password')} errors={passwordErrors}>
        {(props) => (
          <div className="flex gap-2">
            <input
              {...props}
              className={cx(props.className, 'min-w-0 flex-1')}
              type={reveal ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder={t('account.passwordExample')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              aria-label={reveal ? t('account.hidePassword') : t('account.showPassword')}
              onClick={() => setReveal((now) => !now)}
              className="w-[76px] shrink-0 rounded-xl border border-line-strong bg-surface text-sm font-bold hover:border-ink-3"
            >
              {reveal ? t('account.hide') : t('account.show')}
            </button>
          </div>
        )}
      </Field>
      <Button type="submit" size="lg" loading={busy} className="w-full">
        {busy ? t('account.loggingIn') : t('account.logIn')}
      </Button>
    </form>
  )
}
