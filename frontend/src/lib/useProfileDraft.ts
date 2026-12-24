// The part of a profile that is being edited. The server's check is the only one: the
// dashboard never re-implements the profile rules (FR-08-05).
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { ApiError, api, unwrap, type FieldError, type Schemas } from '../api/client'
import type { Profile } from '../api/profiles'
import { t } from '../i18n'
import type { Config } from './catalog'
import { toErrorMap, type ErrorMap } from './errors'
import { nameNewItems } from './new-items'
import { pathKey, setIn, type Path } from './paths'
import { errorText } from './status'

const CHECK_DELAY_MS = 500
// An empty field is not a mistake while somebody is still filling the page in.
const EMPTY = new Set(['missing', 'string_too_short'])

type Input = Schemas['BusinessProfileConfig-Input']

export type ProfileDraft = {
  draft: Config
  /** What the assistant uses now. */
  saved: Config
  dirty: boolean
  saving: boolean
  /** Saved a moment ago, and nothing changed since. */
  justSaved: boolean
  errors: ErrorMap
  /** Why the last save did not happen. */
  problem: string | null
  /** Someone else saved while this page was being edited. */
  conflict: boolean
  set: (path: Path, value: unknown) => void
  errorsAt: (path: Path) => string[]
  save: () => Promise<void>
  undo: () => void
  /** Drop the changes made here and take the version somebody else saved. */
  takeTheirs: () => Promise<void>
}

export function useProfileDraft(profile: Profile): ProfileDraft {
  const queryClient = useQueryClient()
  // `base` is the version these edits started from: a save over a newer one is refused.
  const [base, setBase] = useState({ version: profile.version, config: profile.config })
  const [draft, setDraft] = useState<Config>(profile.config)
  const [found, setFound] = useState<FieldError[]>([])
  const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [conflict, setConflict] = useState(false)
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(base.config), [draft, base])

  function start(next: Profile) {
    setBase({ version: next.version, config: next.config })
    setDraft(next.config)
    setFound([])
    setTried(false)
    setProblem(null)
    setConflict(false)
  }
  // A newer version arrived and nothing would be lost: show it.
  if (profile.version !== base.version && !dirty && !saving) start(profile)

  // Check a moment after the last change, so mistakes show before saving.
  useEffect(() => {
    if (!dirty) return
    let stale = false
    const timer = setTimeout(() => {
      unwrap(api.POST('/api/v1/profiles/validate', { body: nameNewItems(draft) }))
        .then((report) => !stale && setFound(report.valid ? [] : (report.errors as FieldError[])))
        .catch(() => undefined) // Saving checks again, and says what is wrong.
    }, CHECK_DELAY_MS)
    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [draft, dirty])

  const errors = useMemo(() => toErrorMap(dirty ? found.filter((error) => tried || !EMPTY.has(error.type)) : []), [dirty, found, tried])
  const errorsAt = useCallback((path: Path) => errors.get(pathKey(path)) ?? [], [errors])

  const set = useCallback((path: Path, value: unknown) => {
    setDraft((current) => setIn(current, path, value))
    setJustSaved(false)
    setProblem(null)
  }, [])

  function undo() {
    start({ ...profile, ...base })
  }

  async function takeTheirs() {
    try {
      const latest = await unwrap(api.GET('/api/v1/profiles/{profile_id}', { params: { path: { profile_id: profile.id } } }))
      queryClient.setQueryData(['profile', profile.id], latest)
      start(latest)
    } catch (error) {
      setProblem(errorText(error))
    }
  }

  async function save() {
    setSaving(true)
    setTried(true)
    setProblem(null)
    try {
      const updated = await unwrap(
        api.PUT('/api/v1/profiles/{profile_id}', {
          params: { path: { profile_id: profile.id } },
          body: { version: base.version, config: nameNewItems(draft) as Input },
        }),
      )
      start(updated)
      setJustSaved(true)
      queryClient.setQueryData(['profile', profile.id], updated)
      await queryClient.invalidateQueries({ queryKey: ['profiles'] })
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) setConflict(true)
      else if (error instanceof ApiError && error.errors.length > 0) {
        setFound(error.errors)
        setProblem(t('setup.fix'))
        // Take the person to the first field that needs them (NFR02-02).
        requestAnimationFrame(() => document.querySelector<HTMLElement>('main [aria-invalid="true"]')?.focus())
      } else setProblem(errorText(error))
    } finally {
      setSaving(false)
    }
  }

  return { draft, saved: base.config, dirty, saving, justSaved: justSaved && !dirty, errors, problem, conflict, set, errorsAt, save, undo, takeTheirs }
}
