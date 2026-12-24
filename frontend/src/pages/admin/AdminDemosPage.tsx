import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Mail } from 'lucide-react'
import { useState } from 'react'

import { useDemoRequestsQuery, type DemoRequest } from '../../api/admin'
import { adminApi } from '../../api/admin-client'
import { unwrap, type Schemas } from '../../api/client'
import { Button, ButtonLink, Card, Detail, EmptyState, ErrorState, Field, Loading, Notice, PageHeader, Segmented, StatusPill, cx, useToast } from '../../components/ui'
import { lookup, t, tn } from '../../i18n'
import { contactLink, isEmail } from '../../lib/contact'
import { formatRelative } from '../../lib/format'
import { errorText } from '../../lib/status'
import type { Kind } from '../../lib/templates'
import { useWide } from '../../lib/useWide'
import type { NewBusinessStart } from './AdminNewBusinessPage'

type Show = 'all' | DemoRequest['status']
const FILTERS: { value: Show; label: string }[] = [
  { value: 'all', label: t('common.all') },
  { value: 'new', label: t('admin.demos.fresh') },
  { value: 'handled', label: t('admin.demos.handled') },
]

/** People who asked for a demo on the website, and what the team did about it (ADR-0016). */
export function AdminDemosPage() {
  const requests = useDemoRequestsQuery()
  const wide = useWide()
  const [show, setShow] = useState<Show>('all')
  const [chosen, setChosen] = useState<string | null>(null)
  const all = requests.data ?? []
  const waiting = all.filter((item) => item.status === 'new').length
  const rows = all.filter((item) => show === 'all' || item.status === show)
  const open = rows.find((item) => item.id === chosen) ?? (wide ? rows[0] : undefined)

  return (
    <>
      <PageHeader
        title={t('admin.demos.title')}
        description={requests.data && all.length > 0 && (waiting ? tn('admin.demos.waiting', waiting) : t('admin.demos.allAnswered'))}
        actions={all.length > 0 && <Segmented label={t('admin.demos.show')} value={show} options={FILTERS} onChange={setShow} />}
      />
      {requests.isPending && <Loading rows={5} />}
      {requests.isError && <ErrorState error={requests.error} onRetry={() => void requests.refetch()} />}
      {requests.data && rows.length === 0 && (
        <Card flush>
          <EmptyState icon={<Mail aria-hidden />} title={all.length ? t('admin.demos.noneHere') : t('admin.demos.none')}>
            {all.length ? t('admin.demos.noneHereDetail') : t('admin.demos.noneDetail')}
          </EmptyState>
        </Card>
      )}
      {rows.length > 0 && (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
          <ul aria-label={t('admin.demos.list')} className="min-w-0 overflow-hidden rounded-2xl border border-line bg-surface">
            {rows.map((item) => {
              const on = item.id === open?.id
              return (
                <li key={item.id} className="border-b border-line last:border-b-0">
                  <button
                    type="button"
                    aria-expanded={wide ? undefined : on}
                    aria-pressed={wide ? on : undefined}
                    onClick={() => setChosen(on && !wide ? null : item.id)}
                    className={cx('flex min-h-[72px] w-full flex-wrap items-center gap-x-4 gap-y-1.5 px-5 py-3 text-start -outline-offset-3', on ? 'bg-brand-soft' : 'hover:bg-surface-2')}
                  >
                    <span className="min-w-0 flex-[1_1_200px]">
                      <strong className="block break-words">{item.business_name}</strong>
                      <span className="block text-[13.5px] break-words text-ink-2">{t('admin.demos.line', { kind: kindOf(item), name: item.name, when: formatRelative(item.created_at) })}</span>
                    </span>
                    <StatusPill status={item.status} />
                  </button>
                  {!wide && on && (
                    <div className="border-t border-line bg-surface-2 p-5">
                      <Request key={item.id} item={item} />
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          {wide && open && (
            <section aria-label={t('admin.demos.chosen')} className="sticky top-6 rounded-3xl border border-line bg-surface-2 p-6">
              <Request key={open.id} item={open} />
            </section>
          )}
        </div>
      )}
    </>
  )
}

function kindOf(item: DemoRequest): string {
  return lookup('admin.demos.kind', item.business_type) ?? item.business_type
}

function Request({ item }: { item: DemoRequest }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [note, setNote] = useState(item.note ?? '')
  const update = useMutation({
    mutationFn: (change: Schemas['DemoRequestUpdate']) => unwrap(adminApi.PATCH('/api/v1/admin/demo-requests/{request_id}', { params: { path: { request_id: item.id } }, body: change })),
    onSuccess: async (_, change) => {
      await queryClient.invalidateQueries({ queryKey: ['admin'] })
      if (!change.status) toast.success(t('admin.demos.noteSaved'))
    },
  })
  // "Dr. Saad Mirza" is not on first-name terms with "Dr.".
  const [word] = item.name.split(' ')
  const first = word.endsWith('.') ? item.name : word
  const mail = isEmail(item.contact)
  const changed = note.trim() !== (item.note ?? '')
  const start: NewBusinessStart = { kind: item.business_type as Kind, name: item.business_name, owner: item.name, email: mail ? item.contact : '' }

  return (
    <div className="space-y-[18px]">
      <div>
        <h2 className="text-2xl break-words">{item.business_name}</h2>
        <p className="text-ink-2">{t('admin.demos.asked', { kind: kindOf(item), when: formatRelative(item.created_at) })}</p>
      </div>
      {item.message ? <blockquote className="font-quote text-[26px] leading-tight break-words whitespace-pre-line italic">“{item.message}”</blockquote> : <p className="text-ink-2">{t('admin.demos.noMessage')}</p>}
      <dl className="flex flex-wrap gap-x-6 gap-y-3">
        <Detail label={t('admin.demos.name')}>{item.name}</Detail>
        <Detail label={t('admin.demos.contact')}>
          <bdi dir="ltr" className="break-all">
            {item.contact}
          </bdi>
        </Detail>
      </dl>
      {update.isError && <Notice>{errorText(update.error)}</Notice>}
      <div className="flex flex-wrap gap-2">
        <a href={contactLink(item.contact)} className="inline-flex h-11 items-center rounded-full border border-brand bg-brand px-[18px] text-sm font-bold text-on-brand hover:border-brand-hover hover:bg-brand-hover">
          {t(mail ? 'admin.demos.write' : 'admin.demos.call', { name: first })}
        </a>
        {/* Marking it also keeps a note that was typed but not saved yet. */}
        <Button variant="secondary" loading={update.isPending} onClick={() => update.mutate({ status: item.status === 'new' ? 'handled' : 'new', ...(changed ? { note: note.trim() } : {}) })}>
          {item.status === 'new' ? t('admin.demos.mark') : t('admin.demos.reopen')}
        </Button>
      </div>
      {item.handled_at && <p className="text-[13.5px] text-ink-2">{t('admin.demos.handledWhen', { when: formatRelative(item.handled_at) })}</p>}
      <Field label={t('admin.demos.note')}>{(props) => <textarea {...props} rows={3} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} />}</Field>
      {changed && (
        <Button variant="secondary" size="sm" disabled={update.isPending} onClick={() => update.mutate({ note: note.trim() })}>
          {t('admin.demos.saveNote')}
        </Button>
      )}
      <div className="border-t border-line pt-4">
        {item.business_type === 'other' ? (
          <p className="text-ink-2">{t('admin.demos.cannot')}</p>
        ) : (
          <ButtonLink variant="secondary" to="/admin/businesses/new" state={start}>
            {t('admin.demos.createBusiness')}
          </ButtonLink>
        )}
      </div>
    </div>
  )
}
