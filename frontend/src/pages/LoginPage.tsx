import { Eye, EyeOff, LogIn } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router'

import { useAuth } from '../api/auth-context'
import { Logo } from '../components/shell/Logo'
import { Switchboard } from '../components/shell/Switchboard'
import { Button, Field, Notice } from '../components/ui'
import { errorText } from '../lib/status'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function checkEmail(value: string): string[] {
  if (!value.trim()) return ['Enter the email your administrator registered.']
  if (!EMAIL.test(value.trim())) return ['Enter an email address like name@business.com.']
  return []
}

function checkPassword(value: string): string[] {
  return value ? [] : ['Enter your password.']
}

export function LoginPage() {
  const { operator, notice, login } = useAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [reveal, setReveal] = useState(false)
  const [touched, setTouched] = useState({ email: false, password: false })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (operator) {
    const from = (location.state as { from?: string } | null)?.from ?? '/'
    return <Navigate to={from} replace />
  }

  const emailErrors = touched.email ? checkEmail(email) : []
  const passwordErrors = touched.password ? checkPassword(password) : []

  async function submit(event: FormEvent) {
    event.preventDefault()
    setTouched({ email: true, password: true })
    if (checkEmail(email).length || checkPassword(password).length) return
    setBusy(true)
    setError(null)
    try {
      await login(email.trim(), password)
    } catch (caught) {
      // The API gives one message for every failure (FR-01-03); show it as it is.
      setError(errorText(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[minmax(26rem,1fr)_1.15fr]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link to="/" aria-label="AgentIQ home" className="self-start rounded-lg">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">Log in to your dashboard</h1>
          <p className="mt-2 text-sm text-ink-2">Manage your assistant, read conversations and follow up with customers.</p>
          <form onSubmit={submit} noValidate className="mt-8 space-y-5">
            {notice && !error && <Notice tone="info">{notice}</Notice>}
            {error && <Notice>{error}</Notice>}
            <Field label="Email" errors={emailErrors}>
              {(props) => (
                <input
                  {...props}
                  type="email"
                  autoComplete="username"
                  value={email}
                  placeholder="you@business.com"
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => email && setTouched((t) => ({ ...t, email: true }))}
                />
              )}
            </Field>
            <Field label="Password" errors={passwordErrors}>
              {(props) => (
                <div className="relative">
                  <input
                    {...props}
                    className={`${props.className} pr-10`}
                    type={reveal ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setReveal((value) => !value)}
                    aria-label={reveal ? 'Hide password' : 'Show password'}
                    aria-pressed={reveal}
                    className="absolute inset-y-0 right-0 grid w-10 place-items-center rounded-r-lg text-ink-3 hover:text-ink"
                  >
                    {reveal ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
                  </button>
                </div>
              )}
            </Field>
            <Button type="submit" loading={busy} icon={<LogIn aria-hidden className="size-4" />} className="w-full">
              {busy ? 'Logging in…' : 'Log in'}
            </Button>
          </form>
          <p className="mt-6 text-xs leading-5 text-ink-3">
            No account yet? Your administrator creates one with <code className="rounded bg-surface-2 px-1 py-0.5 font-mono text-[11px] text-ink-2">python -m app.cli create-operator</code>.
          </p>
        </div>
        <p className="text-xs text-ink-3">Multi-agent customer support for hotels, restaurants and clinics.</p>
      </div>
      <Switchboard />
    </main>
  )
}
