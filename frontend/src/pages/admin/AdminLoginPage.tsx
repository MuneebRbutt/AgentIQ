import { LogIn, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router'

import { useAdminAuth } from '../../api/admin-auth-context'
import { Logo } from '../../components/shell/Logo'
import { Button, Field, Notice } from '../../components/ui'
import { errorText } from '../../lib/status'

/** The AgentIQ team's login (ADR-0015). Business owners log in at /login instead. */
export function AdminLoginPage() {
  const { admin, notice, login } = useAdminAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (admin) {
    const from = (location.state as { from?: string } | null)?.from ?? '/admin'
    return <Navigate to={from} replace />
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!email.trim() || !password) {
      setError('Enter your email and password.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await login(email.trim(), password)
    } catch (caught) {
      setError(errorText(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-6 py-12">
      <div className="w-full max-w-sm animate-rise rounded-2xl border border-line bg-surface p-7 shadow-pop">
        <div className="mb-6 h-[3px] w-16 rounded-full bg-[linear-gradient(90deg,var(--admin),var(--brand))]" aria-hidden />
        <div className="mb-8 flex items-center gap-3">
          <Logo />
            <span className="inline-flex items-center gap-1.5 rounded-full bg-admin-soft px-2.5 py-0.5 text-xs font-medium text-admin">
              <ShieldCheck aria-hidden className="size-3" />
              Admin console
            </span>
        </div>
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">AgentIQ team login</h1>
        <p className="mt-2 text-sm text-ink-2">Onboard businesses, assign phone numbers and watch the platform.</p>
        <form onSubmit={submit} noValidate className="mt-8 space-y-5">
          {notice && !error && <Notice tone="info">{notice}</Notice>}
          {error && <Notice>{error}</Notice>}
          <Field label="Email">
            {(props) => <input {...props} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />}
          </Field>
          <Field label="Password">
            {(props) => (
              <input {...props} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            )}
          </Field>
          <Button type="submit" loading={busy} icon={<LogIn aria-hidden className="size-4" />} className="w-full">
            {busy ? 'Logging in…' : 'Log in'}
          </Button>
        </form>
        <p className="mt-6 text-xs leading-5 text-ink-3">
          Accounts are created with <code className="rounded bg-surface-2 px-1 py-0.5 font-mono text-[11px] text-ink-2">python -m app.cli create-admin</code>.
        </p>
      </div>
    </main>
  )
}
