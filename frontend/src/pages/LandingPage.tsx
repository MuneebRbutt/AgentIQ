import Lenis from 'lenis'
import { ArrowRight, BookOpen, CalendarDays, LogIn, MessageCircleMore, Moon, PhoneCall, Siren, Sun } from 'lucide-react'
import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

import { LogoMark } from '../components/shell/Logo'
import { StatusPill } from '../components/ui'
import { useTheme } from '../lib/theme'
import { CallStage } from './landing/CallStage'
import { Pipeline } from './landing/Pipeline'

const NAV = [
  { href: '#call', label: 'The call' },
  { href: '#how', label: 'How it works' },
  { href: '#evaluation', label: 'Evaluation' },
  { href: '#team', label: 'Team' },
]

/** The public front door at `/` for visitors: one sample call explained step by step,
 *  then the architecture, the operator side, the evaluation method and the team. */
export function LandingPage() {
  // Smooth inertial scrolling on the public landing page only (disabled under reduced motion).
  useEffect(() => {
    if (typeof window.matchMedia !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lenis = new Lenis({ duration: 1.05, smoothWheel: true })
    let raf = 0
    const loop = (time: number) => {
      lenis.raf(time)
      raf = window.requestAnimationFrame(loop)
    }
    raf = window.requestAnimationFrame(loop)
    return () => {
      window.cancelAnimationFrame(raf)
      lenis.destroy()
    }
  }, [])

  return (
    <div className="min-h-screen bg-canvas">
      <a href="#call" className="sr-only z-[70] rounded-md bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:inset-s-2">
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#051311]/90 backdrop-blur-md">
        <nav aria-label="Main" className="mx-auto flex h-16 max-w-[1320px] items-center gap-6 px-5 sm:px-8">
          <a href="#call" className="flex items-center gap-2.5 rounded-lg" style={{ ['--brand' as string]: '#3cc4ae', ['--on-brand' as string]: '#06231e' }}>
            <LogoMark />
            <span className="text-[15px] font-semibold tracking-[-0.01em] text-[#e6f4f1]">AgentIQ</span>
          </a>
          <ul className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="rounded-md px-3 py-2 text-[13px] font-medium text-[#a9c9c2] transition-colors hover:bg-white/5 hover:text-[#e6f4f1]">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
          <ThemeSwitch />
          <Link
            to="/login"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/20 px-3.5 text-[13px] font-medium text-[#e6f4f1] transition-colors hover:border-white/40 hover:bg-white/5"
          >
            <LogIn aria-hidden className="size-4" />
            Log in
          </Link>
        </nav>
      </header>

      <main>
        <CallStage />

        <Section id="how" title="How a turn runs" lead="The same path for every message, on every channel. Choose a stage to see what it does and what it is built with.">
          <Pipeline />
        </Section>

        <OperatorSection />

        <EvaluationSection />

        <TeamSection />
      </main>

      <footer className="obsidian-stage text-[#e9f6f3]">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-8 px-5 py-16 sm:px-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="max-w-[22ch] text-[clamp(1.75rem,3vw,2.5rem)] leading-tight font-semibold tracking-[-0.03em] text-balance">
              See the agents work on your own profile.
            </p>
            <p className="mt-3 text-sm text-[#8fb5ae]">Operators get an account from their administrator; there is no public sign-up.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/login"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#3cc4ae] px-5 text-[15px] font-semibold text-[#06231e] transition-colors hover:bg-[#5ad3bf]"
            >
              Open the dashboard
              <ArrowRight aria-hidden className="size-4" />
            </Link>
            <a href="#call" className="inline-flex h-11 items-center rounded-lg border border-white/20 px-5 text-[15px] font-medium transition-colors hover:border-white/40 hover:bg-white/5">
              Back to the call
            </a>
          </div>
        </div>
        <div className="border-t border-white/10">
          <p className="mx-auto max-w-[1320px] px-5 py-5 text-xs text-[#7fa39c] sm:px-8">
            AgentIQ · Final Year Project, BS Software Engineering, COMSATS University Islamabad, Lahore Campus.
          </p>
        </div>
      </footer>
    </div>
  )
}

/** Light or dark for the reading sections; the call stage stays dark either way. */
function ThemeSwitch() {
  const { choice, choose } = useTheme()
  const dark = choice === 'dark' || (choice === 'system' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  return (
    <button
      type="button"
      onClick={() => choose(dark ? 'light' : 'dark')}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="ms-auto grid size-9 place-items-center rounded-lg text-[#a9c9c2] transition-colors hover:bg-white/5 hover:text-[#e6f4f1]"
    >
      {dark ? <Sun aria-hidden className="size-4" /> : <Moon aria-hidden className="size-4" />}
    </button>
  )
}

function Section({ id, title, lead, children, className }: { id: string; title: string; lead?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={className ?? 'scroll-mt-16 border-b border-line'}>
      <div className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8 lg:py-28">
        <h2 id={`${id}-title`} className="max-w-[24ch] text-[clamp(1.9rem,3.2vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-ink text-balance">
          {title}
        </h2>
        {lead && <p className="mt-4 max-w-[60ch] text-[17px] leading-7 text-ink-2">{lead}</p>}
        <div className="mt-12">{children}</div>
      </div>
    </section>
  )
}

const OWNER_JOBS: { icon: ReactNode; title: string; body: string }[] = [
  { icon: <BookOpen aria-hidden />, title: 'Describe the business, not the bot', body: 'Services, hours, rooms or doctors, booking rules and hand-off rules in a checked form. Start from the hotel, clinic or restaurant example.' },
  { icon: <MessageCircleMore aria-hidden />, title: 'Try it before customers do', body: 'The test console talks to the real orchestrator and shows the turn trace under every reply.' },
  { icon: <Siren aria-hidden />, title: 'Act on what needs a person', body: 'Escalations wait with the whole conversation attached and a call-back button.' },
  { icon: <CalendarDays aria-hidden />, title: 'Keep bookings and follow-ups in view', body: 'Every booking the assistant made, every confirmation and reminder it queued.' },
]

function OperatorSection() {
  return (
    <section id="operators" aria-labelledby="operators-title" className="scroll-mt-16 border-b border-line bg-surface-2/60">
      <div className="mx-auto grid max-w-[1320px] gap-14 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:py-28">
        <div>
          <h2 id="operators-title" className="max-w-[20ch] text-[clamp(1.9rem,3.2vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-ink text-balance">
            The owner runs it from one dashboard
          </h2>
          <p className="mt-4 max-w-[52ch] text-[17px] leading-7 text-ink-2">
            Clinic and hotel owners never see an API key or a phone-provider setting. They describe their business and deal with the few conversations that need them.
          </p>
          <ul className="mt-10 space-y-6">
            {OWNER_JOBS.map((job) => (
              <li key={job.title} className="grid grid-cols-[2.25rem_1fr] gap-4">
                <span className="grid size-9 place-items-center rounded-lg border border-line bg-surface text-brand [&>svg]:size-4">{job.icon}</span>
                <div>
                  <p className="text-[15px] font-semibold text-ink">{job.title}</p>
                  <p className="mt-1 max-w-[50ch] text-sm leading-6 text-ink-2">{job.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* A miniature of the escalations screen, filled with the sample call's outcome. */}
        <figure className="self-center">
          <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-pop">
            <div className="flex items-center gap-2 border-b border-line bg-surface-2 px-4 py-2.5">
              <span className="size-2.5 rounded-full bg-line-strong" />
              <span className="size-2.5 rounded-full bg-line-strong" />
              <span className="size-2.5 rounded-full bg-line-strong" />
              <span className="ms-3 text-xs text-ink-3">Grand Lahore Hotel · Escalations</span>
            </div>
            <div className="flex items-center justify-between px-5 pt-4 pb-3">
              <p className="text-[15px] font-semibold text-ink">Waiting for a call-back</p>
              <span className="rounded-full bg-bad px-2 py-0.5 text-2xs font-semibold text-white tabular-nums dark:text-[#2a0907]">1</span>
            </div>
            <div className="border-t border-line px-5 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-ink">Ahmed Raza</p>
                <StatusPill status="open" />
                <span className="ms-auto text-xs text-ink-3">Phone call · just now</span>
              </div>
              <p className="mt-2 text-sm leading-6 text-ink-2">“Last time your airport shuttle never showed up. I waited an hour.”</p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-md bg-bad-soft px-1.5 py-0.5 font-medium text-bad">negative 0.93</span>
                <span className="rounded-md bg-warn-soft px-1.5 py-0.5 font-medium text-warn">complaint</span>
                <span className="ms-auto inline-flex h-8 items-center gap-1.5 rounded-md bg-brand px-2.5 font-medium text-on-brand">
                  <PhoneCall aria-hidden className="size-3.5" />
                  Call back
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3 border-t border-line bg-surface-2/50 px-5 py-3.5">
              <CalendarDays aria-hidden className="size-4 text-series-1" />
              <p className="text-sm text-ink-2">
                <span className="font-medium text-ink">GLH-4821</span> · Deluxe room, Fri to Sun
              </p>
              <span className="ms-auto">
                <StatusPill status="confirmed" />
              </span>
            </div>
          </div>
          <figcaption className="mt-3 text-xs text-ink-3">Illustration with the sample call’s data. The real screens are behind the login.</figcaption>
        </figure>
      </div>
    </section>
  )
}

const SYSTEMS = [
  { name: 'AgentIQ', how: 'Orchestrator and four specialist agents' },
  { name: 'Single agent', how: 'One prompt, one model, same tools and data' },
  { name: 'IVR', how: 'A scripted, menu-driven phone system' },
  { name: 'Human', how: 'People answering the same scenarios' },
]

const METRICS = ['Task completion', 'Response time', 'Retrieval accuracy', 'Response accuracy']

const SCENARIOS = [
  { count: 4, label: 'knowledge questions' },
  { count: 1, label: 'new booking' },
  { count: 1, label: 'cancellation by reference' },
  { count: 2, label: 'two requests in one message' },
  { count: 1, label: 'complaint' },
  { count: 1, label: 'question with no answer' },
]

function EvaluationSection() {
  return (
    <Section
      id="evaluation"
      title="Measured against the alternatives"
      lead="The research question is whether splitting the work across agents beats one model doing everything. Every system sees the same callers, the same data and the same rules."
    >
      <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
            {SYSTEMS.map((system) => (
              <li key={system.name} className="grid gap-1 px-5 py-4 sm:grid-cols-[9rem_1fr] sm:items-baseline sm:gap-4">
                <span className={system.name === 'AgentIQ' ? 'text-[15px] font-semibold text-brand-ink dark:text-brand' : 'text-[15px] font-semibold text-ink'}>{system.name}</span>
                <span className="text-sm text-ink-2">{system.how}</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs font-medium text-ink-3">Each one is scored on</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {METRICS.map((metric) => (
              <li key={metric} className="rounded-full border border-line bg-surface px-3 py-1.5 text-[13px] font-medium text-ink">
                {metric}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-[15px] font-semibold text-ink">Ten scenarios per domain, three domains</p>
          <p className="mt-1 text-sm leading-6 text-ink-2">Hotel, restaurant and clinic each get the same mix, with the expected outcome written into every scenario.</p>
          <ul className="mt-5 space-y-2">
            {SCENARIOS.map((scenario) => (
              <li key={scenario.label} className="flex items-baseline gap-3 border-b border-line pb-2 text-sm">
                <span className="w-6 font-mono text-[15px] font-semibold text-ink tabular-nums">{scenario.count}</span>
                <span className="text-ink-2">{scenario.label}</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs leading-5 text-ink-3">
            Reports come from the harness in the repository: <code className="rounded bg-surface-2 px-1 py-0.5 font-mono text-[11px] text-ink-2">python -m app.cli evaluate</code>, repeated runs reported as mean and spread.
          </p>
        </div>
      </div>
    </Section>
  )
}

const TEAM = ['Abdul Haseeb', 'Daoud Haroon', 'Muneeb Ahmed']

function TeamSection() {
  return (
    <section id="team" aria-labelledby="team-title" className="scroll-mt-16">
      <div className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8 lg:py-28">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:items-end">
          <div>
            <h2 id="team-title" className="text-[clamp(1.9rem,3.2vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-ink">Built by</h2>
            <p className="mt-4 max-w-[44ch] text-[17px] leading-7 text-ink-2">
              Final Year Project, BS Software Engineering, COMSATS University Islamabad, Lahore Campus.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-3">
            {TEAM.map((name) => (
              <li key={name} className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-4 shadow-card">
                <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand-ink dark:text-brand">
                  {name
                    .split(' ')
                    .map((part) => part[0])
                    .join('')}
                </span>
                <span className="text-[15px] font-semibold text-ink">{name}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
