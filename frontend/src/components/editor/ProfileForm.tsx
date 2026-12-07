import { CircleAlert, CircleCheck, CircleDot, LoaderCircle, Save } from 'lucide-react'
import { useState } from 'react'

import { ApiError } from '../../api/client'
import { toErrorMap } from '../../lib/errors'
import { errorText } from '../../lib/status'
import { useProfileDraft } from '../../lib/useProfileDraft'
import { useUnsavedGuard } from '../../lib/useUnsavedGuard'
import { Button, ConfirmDialog, Notice, useToast } from '../ui'
import { ProfileEditor } from './ProfileEditor'

type Props = {
  initial: unknown
  saveLabel: string
  /** Saves the checked draft; throws `ApiError` to report a problem. */
  onSave: (draft: unknown) => Promise<void>
  /** A new profile can be saved straight away; an existing one only once changed. */
  isNew?: boolean
}

/** The editor plus its save bar: nothing is saved until the API says the profile is valid. */
export function ProfileForm({ initial, saveLabel, onSave, isNew = false }: Props) {
  const { draft, errors, dirty, checked, setValue, setErrors, check, setDirty } = useProfileDraft(initial)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const toast = useToast()
  const guard = useUnsavedGuard(dirty && !busy)
  const errorCount = [...errors.values()].reduce((sum, messages) => sum + messages.length, 0)

  async function save() {
    setBusy(true)
    setProblem(null)
    setSaved(false)
    try {
      // Mandatory fields are checked before saving (FR-08-05); the save is blocked if any
      // are missing and every problem is highlighted where it is (UC-08 exception).
      if (!(await check(draft))) {
        setProblem('Fix the highlighted fields, then save again.')
        return
      }
      await onSave(draft)
      setDirty(false)
      setSaved(true)
      toast.success('Profile saved', 'The assistant uses it from the next message.')
    } catch (caught) {
      if (caught instanceof ApiError && caught.errors.length > 0) setErrors(toErrorMap(caught.errors))
      setProblem(errorText(caught))
      toast.error('Not saved', errorText(caught))
    } finally {
      setBusy(false)
    }
  }

  const status =
    errorCount > 0
      ? { icon: <CircleAlert aria-hidden className="size-4 text-bad" />, text: `${errorCount} problem${errorCount === 1 ? '' : 's'} to fix` }
      : dirty
        ? { icon: <CircleDot aria-hidden className="size-4 text-warn" />, text: checked ? 'Unsaved changes, all fields valid' : 'Unsaved changes' }
        : saved
          ? { icon: <CircleCheck aria-hidden className="size-4 text-good" />, text: 'Saved. The assistant uses it from the next message.' }
          : { icon: <CircleCheck aria-hidden className="size-4 text-ink-3" />, text: 'No changes' }

  return (
    <div>
      <div className="sticky top-14 z-10 -mx-4 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas/90 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <p className="flex items-center gap-2 text-[13px] text-ink-2" aria-live="polite">
          {busy ? <LoaderCircle aria-hidden className="size-4 animate-spin text-ink-3" /> : status.icon}
          {busy ? 'Checking and saving…' : status.text}
        </p>
        <Button onClick={() => void save()} loading={busy} icon={<Save aria-hidden className="size-4" />} disabled={!dirty && !isNew}>
          {saveLabel}
        </Button>
      </div>
      {problem && <Notice className="mb-5">{problem}</Notice>}
      <ProfileEditor draft={draft} errors={errors} onChange={setValue} />
      <ConfirmDialog
        open={guard.leaving}
        title="Leave without saving?"
        description="Your changes to this profile haven't been saved. If you leave now they're lost."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        onConfirm={guard.leave}
        onCancel={guard.stay}
      />
    </div>
  )
}
