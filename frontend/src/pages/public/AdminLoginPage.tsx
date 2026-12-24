import { Link, Navigate, useLocation } from 'react-router'

import { useAdminAuth } from '../../api/admin-auth-context'
import { LINK } from '../../components/ui'
import { t } from '../../i18n'
import { LoginForm } from './LoginForm'
import { BigTitle, Split } from './Split'
import { Glass } from './WaveField'

export function AdminLoginPage() {
  const { admin, notice, login } = useAdminAuth()
  const from = (useLocation().state as { from?: string } | null)?.from
  if (admin) return <Navigate to={from ?? '/admin'} replace />

  return (
    <Split
      name={t('admin.console')}
      picture={
        <>
          <Glass depth={40} className="top-[16%] inset-s-[10%]">
            <p className="font-display text-[22px] font-bold">{t('login.adminCard')}</p>
            <p className="text-sm text-[#c7cde0]">{t('login.adminCardDetail')}</p>
          </Glass>
          <Glass depth={70} className="top-[42%] inset-e-[10%]">
            <p className="font-display text-[22px] font-bold text-[#6ce9a6]">{t('login.adminCard2')}</p>
            <p className="text-sm text-[#c7cde0]">{t('login.adminCard2Detail')}</p>
          </Glass>
        </>
      }
    >
      <BigTitle em={t('login.adminTitleEm')}>{t('login.adminTitle')}</BigTitle>
      <p className="-mt-3 mb-6 text-ink-2">{t('login.adminText')}</p>
      <LoginForm login={login} notice={notice} />
      <p className="mt-[18px] text-sm text-ink-3">
        {t('login.runBusiness')}{' '}
        <Link to="/login" className={LINK}>
          {t('login.logInHere')}
        </Link>
      </p>
    </Split>
  )
}
