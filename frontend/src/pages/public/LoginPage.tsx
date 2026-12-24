import { Link, Navigate, useLocation } from 'react-router'

import { useAuth } from '../../api/auth-context'
import { LINK } from '../../components/ui'
import { t } from '../../i18n'
import { LoginForm } from './LoginForm'
import { BigTitle, Split } from './Split'
import { Glass } from './WaveField'

export function LoginPage() {
  const { operator, notice, login } = useAuth()
  const { state } = useLocation()
  // `/app` knows which business is theirs, so it decides whether the page asked for is, too.
  if (operator) return <Navigate to="/app" replace state={state} />

  return (
    <Split
      name={t('landing.logIn')}
      picture={
        <>
          <Glass depth={36} className="top-[12%] inset-s-[8%]">
            <p className="font-mono text-xs text-[#c7cde0]">{t('login.incoming')}</p>
            <p className="mt-1.5 mb-3.5 font-bold">{t('login.incomingQuote')}</p>
            <span className="flex h-6 items-center gap-[3px] text-[#9db8ff]">
              {Array.from({ length: 18 }, (_, index) => (
                <i key={index} className="h-full w-[3px] animate-eq-bar rounded-sm bg-current" style={{ animationDelay: `${index * 0.09}s` }} />
              ))}
            </span>
          </Glass>
          <Glass depth={64} className="top-[32%] inset-e-[8%]">
            <p className="font-display text-[22px] font-bold text-[#6ce9a6]">{t('login.booked')}</p>
            <p className="text-[13px] text-[#c7cde0]">{t('login.bookedDetail')}</p>
          </Glass>
          <Glass depth={90} className="top-[52%] inset-s-[18%]">
            <p className="font-bold">{t('login.needsYou')}</p>
            <p className="text-[13px] text-[#c7cde0]">{t('login.needsYouDetail')}</p>
          </Glass>
        </>
      }
    >
      <BigTitle em={t('login.titleEm')}>{t('login.title')}</BigTitle>
      <LoginForm login={login} notice={notice} />
      <p className="mt-[18px] text-sm text-ink-3">
        {t('login.newHere')}{' '}
        <Link to="/demo" className={LINK}>
          {t('landing.requestDemo')}
        </Link>
      </p>
    </Split>
  )
}
