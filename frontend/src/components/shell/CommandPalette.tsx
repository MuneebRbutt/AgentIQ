import { ArrowRight, Building2, CornerDownLeft, Keyboard, LayoutGrid, LogOut, Monitor, Moon, Plus, Search, Sun } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router'

import { useAuth } from '../../api/auth-context'
import { useProfilesQuery } from '../../api/profiles'
import { t } from '../../i18n'
import { humanize } from '../../lib/format'
import { PROFILE_PAGES, profilePath } from '../../lib/profilePages'
import { useTheme } from '../../lib/theme'
import { DomainIcon } from '../DomainIcon'
import { cx } from '../ui'

type Command = { id: string; group: string; label: string; hint?: string; icon: ReactNode; keys?: string[]; run: () => void }

function matches(command: Command, query: string): number {
  if (!query) return 1
  const text = `${command.label} ${command.hint ?? ''} ${command.group}`.toLowerCase()
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.every((word) => text.includes(word))) return 0
  return command.label.toLowerCase().startsWith(words[0]) ? 2 : 1
}

/** Ctrl/Cmd+K: jump to any page or profile, or run an action, from the keyboard. */
export function CommandPalette({ open, onClose, profileId, onShowShortcuts }: { open: boolean; onClose: () => void; profileId: string | null; onShowShortcuts: () => void }) {
  if (!open) return null
  return createPortal(<Palette onClose={onClose} profileId={profileId} onShowShortcuts={onShowShortcuts} />, document.body)
}

function Palette({ onClose, profileId, onShowShortcuts }: { onClose: () => void; profileId: string | null; onShowShortcuts: () => void }) {
  const navigate = useNavigate()
  const profiles = useProfilesQuery()
  const { choose } = useTheme()
  const { logout } = useAuth()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const listId = useId()

  const commands = useMemo<Command[]>(() => {
    const go = (to: string) => () => navigate(to)
    const current = profiles.data?.find((profile) => profile.id === profileId)
    const pages: Command[] = profileId
      ? PROFILE_PAGES.map((page) => ({
          id: `page-${page.segment}`,
          group: current ? current.name : t('profiles.this'),
          label: page.label,
          hint: page.hint,
          icon: <ArrowRight aria-hidden />,
          keys: ['G', page.key.toUpperCase()],
          run: go(profilePath(profileId, page.segment)),
        }))
      : []
    const switchTo: Command[] = (profiles.data ?? [])
      .filter((profile) => profile.id !== profileId)
      .map((profile) => ({
        id: `profile-${profile.id}`,
        group: t('profiles.business'),
        label: profile.name,
        hint: humanize(profile.domain),
        icon: <DomainIcon domain={profile.domain} size="sm" />,
        run: go(profilePath(profile.id, '')),
      }))
    return [
      ...pages,
      ...switchTo,
      { id: 'all', group: t('profiles.business'), label: t('profiles.all'), icon: <LayoutGrid aria-hidden />, keys: ['G', 'P'], run: go('/app') },
      { id: 'new', group: t('profiles.business'), label: t('profiles.new'), hint: t('profiles.newHint'), icon: <Plus aria-hidden />, run: go('/app/profiles/new') },
      { id: 'light', group: t('palette.preferences'), label: t('theme.lightTheme'), icon: <Sun aria-hidden />, run: () => choose('light') },
      { id: 'dark', group: t('palette.preferences'), label: t('theme.darkTheme'), icon: <Moon aria-hidden />, run: () => choose('dark') },
      { id: 'system', group: t('palette.preferences'), label: t('theme.systemTheme'), icon: <Monitor aria-hidden />, run: () => choose('system') },
      { id: 'keys', group: t('palette.preferences'), label: t('shortcuts.title'), icon: <Keyboard aria-hidden />, keys: ['?'], run: onShowShortcuts },
      { id: 'logout', group: t('account.menu'), label: t('account.logOut'), icon: <LogOut aria-hidden />, run: () => void logout() },
    ]
  }, [profiles.data, profileId, navigate, choose, logout, onShowShortcuts])

  const shown = useMemo(
    () =>
      commands
        .map((command, order) => ({ command, score: matches(command, query.trim()), order }))
        .filter((item) => item.score > 0)
        .sort((a, b) => (query ? b.score - a.score : 0) || a.order - b.order)
        .map((item) => item.command),
    [commands, query],
  )
  const index = Math.min(active, Math.max(shown.length - 1, 0))

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    input.current?.focus()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
      before?.focus?.()
    }
  }, [])

  useEffect(() => {
    list.current?.querySelector(`[data-index="${index}"]`)?.scrollIntoView?.({ block: 'nearest' })
  }, [index])

  function run(command: Command | undefined) {
    if (!command) return
    onClose()
    command.run()
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((index + 1) % Math.max(shown.length, 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index - 1 + shown.length) % Math.max(shown.length, 1))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      run(shown[index])
    } else if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
    } else if (event.key === 'Tab') {
      event.preventDefault()
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[12vh]">
      <div aria-hidden className="absolute inset-0 animate-fade-in bg-[#0b0e13]/45 backdrop-blur-[2px]" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={t('palette.title')} onKeyDown={onKeyDown} className="relative w-full max-w-[36rem] animate-pop-in overflow-hidden rounded-2xl border border-line bg-surface shadow-pop">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search aria-hidden className="size-4 shrink-0 text-ink-3" />
          <input
            ref={input}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={shown[index] ? `${listId}-${shown[index].id}` : undefined}
            aria-autocomplete="list"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActive(0)
            }}
            placeholder={t('palette.placeholder')}
            className="h-13 w-full bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-3"
          />
          <kbd className="rounded border border-line px-1.5 py-0.5 font-mono text-[10px] text-ink-3">Esc</kbd>
        </div>
        <ul ref={list} id={listId} role="listbox" aria-label={t('palette.commands')} className="max-h-[min(26rem,60vh)] overflow-y-auto p-2">
          {shown.length === 0 && (
            <li className="flex flex-col items-center gap-2 px-4 py-10 text-center text-[13px] text-ink-3">
              <Building2 aria-hidden className="size-5" />
              {t('palette.nothing', { query })}
            </li>
          )}
          {shown.map((command, position) => {
            const header = command.group !== shown[position - 1]?.group ? command.group : null
            return (
              <li key={command.id} role="presentation">
                {header && <p className="px-2.5 pt-2.5 pb-1 text-xs font-medium text-ink-3">{header}</p>}
                <div
                  id={`${listId}-${command.id}`}
                  role="option"
                  aria-selected={position === index}
                  data-index={position}
                  onPointerMove={() => setActive(position)}
                  onClick={() => run(command)}
                  className={cx(
                    'flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] [&>svg]:size-4 [&>svg]:shrink-0',
                    position === index ? 'bg-brand-soft text-ink [&>svg]:text-brand' : 'text-ink-2 [&>svg]:text-ink-3',
                  )}
                >
                  {command.icon}
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium text-ink">{command.label}</span>
                    {command.hint && <span className="ms-2 text-ink-3">{command.hint}</span>}
                  </span>
                  {command.keys && (
                    <span className="flex gap-1">
                      {command.keys.map((key) => (
                        <kbd key={key} className="min-w-5 rounded border border-line bg-surface-2 px-1 text-center font-mono text-[10px] text-ink-3">
                          {key}
                        </kbd>
                      ))}
                    </span>
                  )}
                  {position === index && <CornerDownLeft aria-hidden className="size-3.5 text-ink-3" />}
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
