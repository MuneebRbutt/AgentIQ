import { ArrowRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

import { Logo } from '../../components/shell/Logo'
import { cx } from '../../components/ui'
import { t } from '../../i18n'
import { useReducedMotion } from '../../lib/useReducedMotion'
import { CallScene } from './CallScene'
import './landing.css'

const SCENES = ['clinic', 'hotel', 'restaurant'] as const
type SceneName = (typeof SCENES)[number]

const STEPS = ['listening', 'understanding', 'checking', 'replying', 'booked'] as const
const LAST = STEPS.length - 1
/** Which specialists work at each step: booking, answers, mood, follow-up. */
const WORKING = [
  [false, false, false, false],
  [false, false, true, false],
  [true, true, false, false],
  [false, false, false, false],
  [false, false, false, true],
]
const STEP_MS = 1500

const QUESTIONS = ['table', 'move', 'breakfast', 'hours', 'price', 'person', 'parking'] as const

const YEAR = new Date().getFullYear()

export function LandingPage() {
  return (
    <>
      <Hero />
      <main id="main">
        <Questions />
        <Product />
        <SetupSteps />
        <Industries />
        <Closing />
      </main>
      <footer className="px-6 py-7">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-4">
          <Logo />
          <span className="text-[13px] text-ink-3">{t('landing.copyright', { year: YEAR })}</span>
        </div>
      </footer>
    </>
  )
}

/** One example call, step by step; people who asked for less motion see its end. */
function useCall() {
  const still = useReducedMotion()
  const [scene, setScene] = useState<SceneName>('clinic')
  const [tick, setTick] = useState(0)
  const [playing, setPlaying] = useState(true)
  const moving = playing && !still

  useEffect(() => {
    if (!moving) return
    // The booked step stays twice as long, then the call starts again.
    const timer = setInterval(() => setTick((now) => (now + 1) % (LAST + 2)), STEP_MS)
    return () => clearInterval(timer)
  }, [moving])

  return {
    scene,
    step: still ? LAST : Math.min(tick, LAST),
    playing,
    still,
    choose: (next: SceneName) => {
      setScene(next)
      setTick(0)
    },
    toggle: () => setPlaying((now) => !now),
  }
}

function Hero() {
  const { scene, step, playing, still, choose, toggle } = useCall()
  const words = `landing.scenes.${scene}` as const
  return (
    <div className="overflow-hidden bg-[#0b1020] px-6 pb-10 text-white">
      <header className="mx-auto flex min-h-[84px] max-w-[1180px] flex-wrap items-center gap-x-8 gap-y-3 py-4">
        <Logo />
        <nav aria-label={t('nav.main')} className="hidden gap-7 text-[14.5px] font-semibold text-[#c7cde0] md:flex">
          <a href="#product" className="hover:text-white">
            {t('landing.product')}
          </a>
          <a href="#setup" className="hover:text-white">
            {t('landing.how')}
          </a>
          <a href="#industries" className="hover:text-white">
            {t('landing.industries')}
          </a>
        </nav>
        <div className="ms-auto flex items-center gap-4 font-semibold sm:gap-6">
          <Link to="/login" className="inline-flex min-h-11 items-center hover:underline">
            {t('landing.logIn')}
          </Link>
          {/* On a phone the same button is right below. */}
          <span className="hidden sm:block">
            <Cta light />
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-[1180px] pt-5 text-center">
        <h1 className="text-[clamp(40px,5.4vw,74px)] leading-[1.02] tracking-[-0.04em]">
          {t('landing.title')}
          <br />
          <Quote className="text-[#9db8ff]">{t('landing.titleEm')}</Quote>
        </h1>
        <p className="mx-auto mt-4 mb-5 max-w-[640px] text-lg text-[#aeb6cf]">{t('landing.lead')}</p>
        <Cta />
        <div role="group" aria-label={t('landing.chooseExample')} className="mt-6 flex flex-wrap justify-center gap-2">
          {SCENES.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={scene === name}
              onClick={() => choose(name)}
              className={cx(
                'min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors',
                scene === name ? 'border-white bg-white text-[#0b1020]' : 'border-white/20 text-[#c7cde0] hover:border-white hover:text-white',
              )}
            >
              {t(`landing.scenes.${name}.tab`)}
            </button>
          ))}
          {!still && (
            <button type="button" onClick={toggle} className="min-h-11 rounded-full border border-white/20 px-4 text-sm font-semibold text-[#c7cde0] hover:border-white hover:text-white">
              {playing ? t('landing.pause') : t('landing.play')}
            </button>
          )}
        </div>
      </div>

      <div className="mx-auto mt-2 grid max-w-[1180px] items-center gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4 lg:min-h-[300px] lg:justify-center">
          <Said who={t('landing.caller')} shown>
            {t(`${words}.ask`)}
          </Said>
          <p className="flex items-center gap-2.5 font-mono text-xs text-[#9db8ff]">
            <Voice bars={3} className="h-3.5 text-[#5b8cff]" />
            {t(`landing.steps.${STEPS[step]}`)}
          </p>
        </div>
        <CallScene speaking={step === 0 || step === 3} working={WORKING[step]} />
        <div className="flex flex-col items-end gap-4 lg:min-h-[300px] lg:justify-center">
          <Said who="AgentIQ" mine shown={step >= 3}>
            {t(`${words}.reply`)}
          </Said>
          <div className={cx('rounded-2xl border border-[#32d583] bg-[#32d583]/15 px-[18px] py-3.5 transition duration-500', step >= LAST ? '' : 'translate-y-3.5 opacity-0')}>
            <p className="font-display text-xl font-bold text-[#6ce9a6]">{t(`${words}.done`)}</p>
            <p className="text-[13px] text-[#c7cde0]">{t('landing.confirmationSent', { business: t(`${words}.business`) })}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function Said({ who, mine = false, shown, children }: { who: string; mine?: boolean; shown: boolean; children: ReactNode }) {
  return (
    <div className={cx('max-w-[320px] transition duration-500', mine && 'self-end', !shown && 'translate-y-3.5 opacity-0')}>
      <p className={cx('mb-1 font-mono text-xs text-[#8d96b3]', mine && 'text-end')}>{who}</p>
      <p className={cx('rounded-2xl px-4 py-3 font-medium', mine ? 'bg-brand' : 'bg-white text-[#0b1020]')}>{children}</p>
    </div>
  )
}

/** The questions customers ask, running past. The second copy closes the loop. */
function Questions() {
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0">
      {QUESTIONS.map((question) => (
        <li key={question} className="mx-2 rounded-full border border-line px-[22px] py-2.5 font-quote text-2xl whitespace-nowrap italic">
          “{t(`landing.questions.${question}`)}”
        </li>
      ))}
    </ul>
  )
  return (
    <section aria-label={t('landing.questionsLabel')} className="overflow-hidden border-b border-line py-7">
      <div className="landing-marquee flex w-max">
        {row(false)}
        {row(true)}
      </div>
    </section>
  )
}

const SLOTS = ['09:30', '09:45', '10:00', '10:15', '10:30']

function Product() {
  return (
    <section id="product" className="px-6 py-20 lg:py-28">
      <div className="mx-auto max-w-[1180px]">
        <Title em={t('landing.productTitleEm')}>{t('landing.productTitle')}</Title>
        <div className="mt-14 grid gap-5 lg:grid-cols-5">
          <Tile className="bg-[#eef3ff] text-[#101828] lg:col-span-3" title={t('landing.books.title')} text={t('landing.books.text')}>
            <div className="rounded-2xl bg-white p-5">
              <p className="mb-3 text-[13px] text-[#5d6679]">{t('landing.books.who')}</p>
              <div className="flex flex-wrap gap-2.5 font-mono">
                {SLOTS.map((slot) => (
                  <span key={slot} className={cx('rounded-[10px] border border-[#d0d5dd] px-4 py-2.5', slot === '10:00' && 'landing-pick')}>
                    {slot}
                  </span>
                ))}
              </div>
            </div>
          </Tile>
          <Tile className="bg-[#f4f0ff] text-[#101828] lg:col-span-2" title={t('landing.knows.title')} text={t('landing.knows.text')}>
            <dl className="relative rounded-2xl bg-white p-5 font-mono text-[13px]">
              <div aria-hidden className="landing-scan absolute inset-x-3 top-[18px] h-7 rounded-lg bg-[#7f56d9]/20" />
              {(
                [
                  ['consultation', '2,000'],
                  ['child', '2,500'],
                  ['followUp', '1,000'],
                  ['cancellation', t('landing.knows.notice')],
                ] as const
              ).map(([line, value]) => (
                <div key={line} className="relative flex justify-between px-1 py-1.5">
                  <dt>{t(`landing.knows.${line}`)}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </Tile>
          <Tile className="bg-[#0b1020] text-white lg:col-span-2 dark:ring-1 dark:ring-line dark:ring-inset" soft="text-[#aeb6cf]" title={t('landing.hands.title')} text={t('landing.hands.text')}>
            <div className="landing-toast flex items-start gap-3.5 rounded-2xl bg-white px-5 py-[18px] text-[#101828]">
              <span aria-hidden className="landing-ping mt-1.5 size-3 shrink-0 rounded-full bg-[#d92d20]" />
              <div>
                <p className="font-bold">{t('landing.hands.alert')}</p>
                <p className="text-sm text-[#475467]">{t('landing.hands.quote')}</p>
              </div>
            </div>
          </Tile>
          <Tile className="bg-[#ecfdf8] text-[#101828] lg:col-span-3" title={t('landing.channels.title')} text={t('landing.channels.text')}>
            <div className="grid gap-3 sm:grid-cols-3">
              <Channel name={t('landing.channels.calls')}>
                <Voice bars={8} className="h-7 text-[#1d55e0]" />
              </Channel>
              <Channel name={t('landing.channels.texts')}>
                <span className="inline-flex h-8 items-center gap-1.5 rounded-2xl rounded-es-sm bg-[#f4f0ff] px-3.5 text-[#7f56d9]">
                  {[0, 0.2, 0.4].map((delay) => (
                    <i key={delay} className="size-[9px] animate-typing rounded-full bg-current" style={{ animationDelay: `${delay}s` }} />
                  ))}
                </span>
              </Channel>
              <Channel name={t('landing.channels.email')}>
                <Letter />
              </Channel>
            </div>
          </Tile>
        </div>
      </div>
    </section>
  )
}

function Tile({ title, text, className, soft = 'text-[#475467]', children }: { title: string; text: string; className: string; soft?: string; children: ReactNode }) {
  return (
    <article className={cx('landing-tile landing-reveal flex min-w-0 flex-col justify-between gap-7 overflow-hidden rounded-3xl p-6 sm:p-8', className)}>
      <div>
        <h3 className="mb-2 text-[28px] leading-tight tracking-[-0.02em]">{title}</h3>
        <p className={cx('max-w-[440px]', soft)}>{text}</p>
      </div>
      {children}
    </article>
  )
}

function Channel({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl bg-white p-[18px]">
      <div aria-hidden className="flex h-[34px] items-center">
        {children}
      </div>
      <p className="mt-2.5 font-bold">{name}</p>
    </div>
  )
}

/** Sound bars: a voice being heard. */
function Voice({ bars, className }: { bars: number; className: string }) {
  return (
    <span aria-hidden className={cx('inline-flex items-center gap-1', className)}>
      {Array.from({ length: bars }, (_, index) => (
        <i key={index} className="h-full w-1 animate-eq-bar rounded-sm bg-current" style={{ animationDelay: `${index * 0.13}s` }} />
      ))}
    </span>
  )
}

function Letter() {
  return (
    <svg viewBox="0 0 48 32" width="48" height="32" className="overflow-hidden">
      <path d="M3 13L24 1l21 12v18H3z" fill="#0e9384" />
      <g className="landing-letter">
        <rect x="9" y="5" width="30" height="24" rx="2" fill="#fff" stroke="#0e9384" strokeWidth="1.5" />
        <path d="M14 11h20M14 16h13" stroke="#0e9384" strokeWidth="2" strokeLinecap="round" />
      </g>
      <path d="M3 13l21 12 21-12v18H3z" fill="#0b7a6e" />
    </svg>
  )
}

function SetupSteps() {
  return (
    <section id="setup" className="bg-surface-2 px-6 py-20 lg:py-[100px]">
      <div className="mx-auto max-w-[1180px]">
        <Title em={t('landing.stepsTitleEm')}>{t('landing.stepsTitle')}</Title>
        <div className="landing-reveal relative mt-[52px]">
          <svg aria-hidden viewBox="0 0 1180 48" preserveAspectRatio="none" className="absolute inset-x-0 top-0 hidden h-12 w-full md:block">
            <path className="landing-flow" d="M236 24H551M629 24H944" fill="none" stroke="var(--link)" strokeWidth="2.5" />
          </svg>
          <ol className="relative grid gap-x-8 gap-y-11 md:grid-cols-3">
            {(['tell', 'connect', 'start'] as const).map((step, index) => (
              <li key={step} className="text-center">
                <span aria-hidden className="mx-auto mb-[18px] grid size-12 place-items-center rounded-full bg-brand font-display text-xl font-bold text-white">
                  {index + 1}
                </span>
                <h3 className="mb-1.5 text-[22px]">{t(`landing.setupSteps.${step}.title`)}</h3>
                <p className="text-ink-2">{t(`landing.setupSteps.${step}.text`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

const INDUSTRY_INK = { clinic: 'text-link', hotel: 'text-agent-answers', restaurant: 'text-[#0b7a6e] dark:text-[#4fc9ba]' }

function Industries() {
  return (
    <section id="industries" className="px-6 py-20 lg:py-28">
      <div className="mx-auto max-w-[1180px]">
        <Title em={t('landing.industriesTitleEm')}>{t('landing.industriesTitle')}</Title>
        <div className="mt-[52px] grid gap-5 md:grid-cols-3">
          {SCENES.map((name) => (
            <article key={name} className="landing-tile landing-reveal rounded-3xl border border-line p-6 sm:p-8">
              <h3 className={cx('font-mono text-xs', INDUSTRY_INK[name])}>{t(`landing.industry.${name}.name`)}</h3>
              <p className="mt-4 mb-5 font-quote text-[34px] leading-[1.15] italic">“{t(`landing.industry.${name}.quote`)}”</p>
              <p className="text-ink-2">{t(`landing.industry.${name}.text`)}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function Closing() {
  return (
    <section className="bg-[#0b1020] px-6 py-24 text-center text-white lg:py-[110px]">
      <h2 className="text-[clamp(36px,5vw,64px)] leading-[1.08] tracking-[-0.035em]">
        {t('landing.closing')}
        <br />
        <Quote className="text-[#9db8ff]">{t('landing.closingEm')}</Quote>
      </h2>
      <p className="mt-[18px] mb-8 text-lg text-[#aeb6cf]">{t('landing.closingText')}</p>
      <Cta />
    </section>
  )
}

function Title({ children, em }: { children: ReactNode; em: ReactNode }) {
  return (
    <h2 className="text-center text-[clamp(34px,4.4vw,56px)] leading-[1.08] tracking-[-0.035em]">
      {children} <Quote className="text-link">{em}</Quote>
    </h2>
  )
}

function Quote({ className, children }: { className: string; children: ReactNode }) {
  return <span className={cx('font-quote font-normal tracking-[-0.01em] italic', className)}>{children}</span>
}

function Cta({ light = false }: { light?: boolean }) {
  return (
    <Link
      to="/demo"
      className={cx(
        'landing-cta inline-flex items-center gap-2.5 rounded-full font-bold whitespace-nowrap',
        light ? 'h-11 bg-white px-5 text-sm text-[#0b1020] sm:h-[52px] sm:px-[26px] sm:text-base' : 'h-[52px] bg-brand px-[26px] text-white',
      )}
    >
      {t('landing.requestDemo')}
      <ArrowRight aria-hidden className="size-[18px]" />
    </Link>
  )
}
