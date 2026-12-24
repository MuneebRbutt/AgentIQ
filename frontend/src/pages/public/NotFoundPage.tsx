import { useState } from 'react'
import { Link } from 'react-router'

import { tokenStore } from '../../api/client'
import { Logo } from '../../components/shell/Logo'
import { t } from '../../i18n'
import { usePageTitle } from '../../lib/page-title'

const EASE = 'transition-transform duration-500 ease-out'

/** A cable that came apart, and joins again when you reach for the way home. */
export function NotFoundPage() {
  usePageTitle(`${t('notFound.title')} ${t('notFound.titleEm')}`)
  const [near, setNear] = useState(false)
  const gap = near ? 0 : 46
  const wire = near ? 'var(--link)' : 'var(--mood-calm)'
  const reach = { onPointerEnter: () => setNear(true), onPointerLeave: () => setNear(false), onFocus: () => setNear(true), onBlur: () => setNear(false) }
  return (
    <main className="flex min-h-screen flex-col p-8">
      <Link to="/" className="self-start rounded-lg">
        <Logo />
      </Link>
      <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
        <svg viewBox="0 0 520 120" role="img" aria-label={t('notFound.cable')} className="w-[520px] max-w-full overflow-visible">
          <g className={EASE} style={{ transform: `translateX(${-gap}px)` }}>
            <path d="M0 60H200" stroke={wire} strokeWidth="8" strokeLinecap="round" />
            <rect x="196" y="36" width="50" height="48" rx="12" fill="var(--agent-core)" />
            <path d="M246 50h14M246 70h14" stroke="var(--agent-core)" strokeWidth="7" />
          </g>
          <g className={EASE} style={{ transform: `translateX(${gap}px)` }}>
            <rect x="260" y="32" width="54" height="56" rx="14" fill="var(--agent-core)" />
            <path d="M314 60H520" stroke={wire} strokeWidth="8" strokeLinecap="round" />
          </g>
        </svg>
        <h1 className="text-[clamp(36px,6vw,60px)] leading-[1.05] tracking-[-0.035em]">
          {t('notFound.title')} <span className="font-quote font-normal text-link italic">{t('notFound.titleEm')}</span>
        </h1>
        <p className="max-w-[440px] text-lg text-ink-2">{t('notFound.detail')}</p>
        <Link to={tokenStore.get() ? '/app' : '/'} {...reach} className="inline-flex h-13 items-center rounded-full bg-brand px-7 font-bold text-white">
          {t('notFound.home')}
        </Link>
        <p aria-hidden className="text-sm text-ink-3">
          {near ? t('notFound.joined') : t('notFound.broken')}
        </p>
      </div>
    </main>
  )
}
