import type { ReactNode } from 'react'
import { Link } from 'react-router'

import { Logo } from '../../components/shell/Logo'
import { usePageTitle } from '../../lib/page-title'
import { WaveField } from './WaveField'

/** A short form beside the moving picture: both logins and the demo request. `name` is for the browser tab. */
export function Split({ name, children, picture }: { name: string; children: ReactNode; picture: ReactNode }) {
  usePageTitle(name)
  return (
    <main className="grid min-h-screen lg:grid-cols-[minmax(27rem,1fr)_1.3fr]">
      <div className="flex flex-col p-6 sm:p-8">
        <Link to="/" className="self-start rounded-lg">
          <Logo />
        </Link>
        <div className="flex flex-1 items-center justify-center py-8">
          <div className="w-full max-w-[380px] animate-rise">{children}</div>
        </div>
      </div>
      <WaveField>{picture}</WaveField>
    </main>
  )
}

/** A big title with its last words in the quote font. */
export function BigTitle({ children, em, end }: { children: ReactNode; em: ReactNode; end?: ReactNode }) {
  return (
    <h1 className="mb-6 text-[44px] leading-[1.06] tracking-[-0.035em]">
      {children} <span className="font-quote text-[1.06em] font-normal tracking-[-0.01em] text-link italic">{em}</span>
      {end && <> {end}</>}
    </h1>
  )
}
