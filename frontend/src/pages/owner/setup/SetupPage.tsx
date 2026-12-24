import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { NavLink } from 'react-router'

import { Bubble } from '../../../components/conversation/Bubble'
import { Button, ConfirmDialog, LINK, Notice, PageHeader, cx } from '../../../components/ui'
import { t } from '../../../i18n'
import { at } from '../../../lib/nav'
import { SETUP_GROUPS, pageOf, type SetupPageId } from '../../../lib/setup'
import type { ProfileDraft } from '../../../lib/useProfileDraft'
import { useUnsavedGuard } from '../../../lib/useUnsavedGuard'
import { useWide } from '../../../lib/useWide'
import { useProfile } from '../profile-context'
import { FormContext } from './form-context'

type Props = {
  page: SetupPageId
  /** The settings this page edits. Pages that only show something have none. */
  form?: ProfileDraft
  /** What callers get from these settings, beside the form. */
  preview?: ReactNode
  children: ReactNode
}

/** One page of the assistant's setup: the menu, the settings, and beside them what a
 *  caller gets, which changes while you type (FR-08-01, NFR02). */
export function SetupPage({ page, form, preview, children }: Props) {
  const wide = useWide()
  const header = <PageHeader title={t(`setup.pages.${page}.title`)} description={t(`setup.pages.${page}.detail`)} actions={wide && form && <SaveRow form={form} />} />
  return (
    <FormContext value={form ?? null}>
      {/* On a wide screen saving is always in reach at the top; on a small one, at the bottom. */}
      <div className={cx(form && 'xl:sticky xl:top-0 xl:z-10 xl:-mt-3 xl:bg-canvas xl:pt-3')}>{header}</div>
      <div className={cx('grid items-start gap-6 lg:grid-cols-[180px_minmax(0,1fr)]', !!preview && 'xl:grid-cols-[180px_minmax(0,1fr)_340px] 2xl:grid-cols-[190px_minmax(0,1fr)_380px]')}>
        <SetupMenu page={page} />
        <div className="min-w-0 space-y-5">
          {form && <Problems form={form} page={page} />}
          {children}
        </div>
        {preview && (
          <section aria-label={t('setup.gets')} className="min-w-0 space-y-[18px] rounded-3xl border border-line bg-surface-2 p-6 max-xl:lg:col-start-2 xl:sticky xl:top-[108px] xl:max-h-[calc(100vh-132px)] xl:overflow-y-auto">
            {preview}
          </section>
        )}
      </div>
      {form && !wide && <SaveBar form={form} />}
      {form && <LeaveGuard form={form} />}
    </FormContext>
  )
}

function SetupMenu({ page }: { page: SetupPageId }) {
  const { id } = useProfile()
  const wide = 'lg:block'
  const list = SETUP_GROUPS.map((group) => (
    <div key={group.id}>
      <p className="px-3 pt-3 pb-1 text-[12.5px] font-bold text-ink-3">{t(`setup.group.${group.id}`)}</p>
      <ul>
        {group.pages.map((item) => (
          <li key={item}>
            <NavLink
              to={at(id, 'setup', item)}
              className={({ isActive }) => cx('flex min-h-11 items-center rounded-xl px-3 text-sm', isActive ? 'bg-night font-bold text-white' : 'font-semibold text-ink-2 hover:bg-surface-3 hover:text-ink')}
            >
              {item === 'try' ? t('setup.tryIt') : t(`setup.pages.${item}.title`)}
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  ))
  return (
    <nav aria-label={t('setup.menu')} className="min-w-0 lg:-mt-3">
      <div className={cx('hidden', wide)}>{list}</div>
      {/* On a small screen the twelve pages fold away behind the name of this one. */}
      <details key={page} className="group rounded-2xl border border-line bg-surface lg:hidden">
        <summary className="flex min-h-12 list-none items-center justify-between gap-3 px-4 font-bold [&::-webkit-details-marker]:hidden">
          <span>
            <span className="font-medium text-ink-3">{t('setup.menu')}: </span>
            {page === 'try' ? t('setup.tryIt') : t(`setup.pages.${page}.title`)}
          </span>
          <ChevronDown aria-hidden className="size-5 shrink-0 transition-transform group-open:rotate-180" />
        </summary>
        <div className="border-t border-line p-2">{list}</div>
      </details>
    </nav>
  )
}

function SaveRow({ form }: { form: ProfileDraft }) {
  const { dirty, saving, justSaved } = form
  return (
    <>
      <span role="status" className={cx('text-sm', justSaved ? 'font-semibold text-good' : 'text-ink-2')}>
        {justSaved ? t('setup.saved') : dirty ? t('setup.unsaved') : ''}
      </span>
      {dirty && !saving && (
        <Button variant="ghost" onClick={form.undo}>
          {t('setup.undo')}
        </Button>
      )}
      <Button loading={saving} disabled={!dirty} onClick={() => void form.save()}>
        {saving ? t('common.saving') : t('common.save')}
      </Button>
    </>
  )
}

/** The same at the bottom of a small screen, there only when it has something to say. */
function SaveBar({ form }: { form: ProfileDraft }) {
  if (!form.dirty && !form.justSaved) return null
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface px-4 py-3 sm:-mx-8 sm:px-8">
      <SaveRow form={form} />
    </div>
  )
}

/** What stops this page from being saved, and where to go if the mistake is elsewhere. */
function Problems({ form, page }: { form: ProfileDraft; page: SetupPageId }) {
  const { id } = useProfile()
  const keys = [...form.errors.keys()]
  // Mistakes in a whole part ("open on at least one day") have no field to stand under.
  const general = keys.filter((key) => !key.includes('.') && (key === '' || pageOf(key) === page) && !FIELDS.has(key))
  const elsewhere = [...new Set(keys.filter((key) => key !== '').map(pageOf))].filter((item) => item !== page)
  if (form.conflict) {
    return (
      <Notice
        title={t('setup.conflict')}
        action={
          <Button size="sm" variant="secondary" onClick={() => void form.takeTheirs()}>
            {t('setup.takeTheirs')}
          </Button>
        }
      >
        {t('setup.conflictDetail')}
      </Notice>
    )
  }
  if (!form.problem && general.length === 0 && elsewhere.length === 0) return null
  return (
    <Notice title={elsewhere.length > 0 ? t('setup.elsewhere') : undefined}>
      {elsewhere.map((item) => (
        <NavLink key={item} to={at(id, 'setup', item)} className={cx(LINK, 'me-3')}>
          {t(`setup.pages.${item}.title`)}
        </NavLink>
      ))}
      {elsewhere.length === 0 && [form.problem, ...general.flatMap((key) => form.errors.get(key) ?? [])].filter(Boolean).join(' ')}
    </Notice>
  )
}

const FIELDS = new Set(['name', 'description', 'domain', 'timezone', 'currency'])

function LeaveGuard({ form }: { form: ProfileDraft }) {
  const guard = useUnsavedGuard(form.dirty && !form.saving)
  return (
    <ConfirmDialog
      open={guard.leaving}
      title={t('setup.leave')}
      description={t('setup.leaveDetail')}
      confirmLabel={t('setup.leaveNow')}
      cancelLabel={t('setup.stay')}
      onConfirm={guard.leave}
      onCancel={guard.stay}
    />
  )
}

export function PreviewTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div>
      <h2 className="text-[22px] leading-tight">{title}</h2>
      {children && <p className="mt-1 text-sm text-ink-2">{children}</p>}
    </div>
  )
}

/** A question and the answer these settings lead to. */
export function Talk({ ask, reply }: { ask: string; reply: string }) {
  return (
    <div aria-live="polite" className="flex flex-col gap-3">
      <Bubble who={t('setup.caller')}>{ask}</Bubble>
      <Bubble who="AgentIQ" ours>
        {reply}
      </Bubble>
    </div>
  )
}
