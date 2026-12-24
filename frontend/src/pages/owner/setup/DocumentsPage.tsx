import { useMutation, useQueryClient } from '@tanstack/react-query'
import { FileText } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { DragEvent } from 'react'

import { api, unwrap, upload, type Schemas } from '../../../api/client'
import { useAsk, useDocumentQuery, useDocumentsQuery, type Answer, type KnowledgeDocument } from '../../../api/knowledge'
import { Badge, Button, Card, EmptyState, ErrorState, Loading, Notice, cx, useToast } from '../../../components/ui'
import { t } from '../../../i18n'
import { formatRelative } from '../../../lib/format'
import { bestSentence, markedIn } from '../../../lib/marked'
import { errorText } from '../../../lib/status'
import { useProfile } from '../profile-context'
import { AskPanel } from './AskPanel'
import { PreviewTitle, SetupPage } from './SetupPage'

const EXTENSIONS = ['.pdf', '.docx', '.txt', '.md']

type Upload = { name: string; state: 'reading' | 'ready' | 'replaced' | 'failed'; why?: string }

/** Files the assistant answers from: add, open, check an answer, delete (FR-05, UC-05). */
export function DocumentsPage() {
  const { id } = useProfile()
  const queryClient = useQueryClient()
  const documents = useDocumentsQuery(id)
  const ask = useAsk(id)
  const [chosen, setChosen] = useState<string | null>(null)
  const [uploads, setUploads] = useState<Upload[]>([])
  const list = documents.data ?? []
  const open = list.find((document) => document.id === chosen) ?? list[0]

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['documents', id] })
  // Only the list: reading the text of a document that was just deleted would fail.
  const refreshList = () => queryClient.invalidateQueries({ queryKey: ['documents', id], exact: true })

  async function add(files: File[]) {
    setUploads(files.map((file) => ({ name: file.name, state: 'reading' })))
    const finish = (index: number, result: Partial<Upload>) => setUploads((all) => all.map((item, position) => (position === index ? { ...item, ...result } : item)))
    for (const [index, file] of files.entries()) {
      if (!EXTENSIONS.some((extension) => file.name.toLowerCase().endsWith(extension))) {
        finish(index, { state: 'failed', why: t('setup.documents.wrongType') })
        continue
      }
      try {
        const document = await upload<Schemas['UploadOut']>(`/api/v1/profiles/${id}/documents`, file)
        finish(index, { state: document.replaced ? 'replaced' : 'ready' })
        await refresh()
        setChosen(document.id)
      } catch (error) {
        finish(index, { state: 'failed', why: errorText(error) })
      }
    }
  }

  function check(question: string) {
    ask.mutate(question, { onSuccess: (answer) => answer.source?.documentId && setChosen(answer.source.documentId) })
  }

  return (
    <SetupPage
      page="documents"
      preview={
        <>
          <PreviewTitle title={t('setup.documents.check')}>{t('setup.documents.checkDetail')}</PreviewTitle>
          <AskPanel ideas={[]} asking={ask.isPending} answer={ask.data} error={ask.error} from={fromWords(ask.data)} onAsk={check} />
        </>
      }
    >
      <DropZone busy={uploads.some((item) => item.state === 'reading')} onFiles={(files) => void add(files)} />
      {uploads.map((item, index) => (
        <UploadCard key={`${index}-${item.name}`} item={item} />
      ))}
      {documents.isPending && <Loading />}
      {documents.isError && <ErrorState error={documents.error} onRetry={() => void documents.refetch()} />}
      {documents.data &&
        (list.length === 0 ? (
          <Card>
            <EmptyState compact icon={<FileText aria-hidden />} title={t('setup.documents.none')}>
              {t('setup.documents.noneDetail')}
            </EmptyState>
          </Card>
        ) : (
          <Card flush title={t('setup.documents.list')}>
            <ul>
              {list.map((document) => (
                <li key={document.id} className="border-b border-line last:border-b-0 last:[&>button]:rounded-b-2xl">
                  <button
                    type="button"
                    aria-pressed={document.id === open?.id}
                    onClick={() => setChosen(document.id)}
                    className={cx('flex min-h-16 w-full items-center gap-3.5 px-5 py-2.5 text-start transition-colors', document.id === open?.id ? 'bg-brand-soft' : 'hover:bg-surface-2')}
                  >
                    <FileText aria-hidden className="size-6 shrink-0 text-link" />
                    <span className="min-w-0 flex-1">
                      <strong className="block break-words">{document.filename}</strong>
                      <span className="text-[13px] text-ink-3">{t('setup.documents.updated', { when: formatRelative(document.updated_at) })}</span>
                    </span>
                    <Badge tone="good">{t('setup.documents.readyState')}</Badge>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      {open && <OpenDocument key={open.id} profileId={id} document={open} answer={ask.data} onDeleted={refreshList} />}
    </SetupPage>
  )
}

function fromWords(answer: Answer | undefined): string {
  if (!answer?.source) return t('setup.documents.notFound')
  return answer.source.documentId ? t('setup.documents.found', { name: answer.source.filename }) : t('setup.documents.foundProfile')
}

function DropZone({ busy, onFiles }: { busy: boolean; onFiles: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  function onDrop(event: DragEvent) {
    event.preventDefault()
    setOver(false)
    if (!busy && event.dataTransfer.files.length > 0) onFiles([...event.dataTransfer.files])
  }
  return (
    <div
      onDragOver={(event) => {
        event.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
      className={cx('rounded-[20px] border-2 border-dashed px-6 py-7 text-center transition-colors', over ? 'border-link bg-brand-soft' : 'border-ink-3')}
    >
      <p className="font-display text-[21px] font-bold">{over ? t('setup.documents.dropNow') : t('setup.documents.drop')}</p>
      <p className="mt-1 mb-3.5 text-sm text-ink-3">{t('setup.documents.types')}</p>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        accept={EXTENSIONS.join(',')}
        aria-label={t('setup.documents.choose')}
        onChange={(event) => {
          const files = [...(event.target.files ?? [])]
          event.target.value = ''
          if (files.length > 0) onFiles(files)
        }}
      />
      <Button loading={busy} onClick={() => input.current?.click()}>
        {t('setup.documents.choose')}
      </Button>
    </div>
  )
}

const STEP_MS = 700

/** What happens to a file, step by step. The API answers once, at the end, so the last step
 *  waits for that answer; it never says "ready" early. */
function UploadCard({ item }: { item: Upload }) {
  const [step, setStep] = useState(0)
  const reading = item.state === 'reading'
  useEffect(() => {
    if (!reading) return
    const timer = setTimeout(() => setStep(1), STEP_MS)
    return () => clearTimeout(timer)
  }, [reading])
  if (item.state === 'failed') return <Notice title={t('setup.documents.failed', { name: item.name })}>{item.why}</Notice>
  const done = reading ? step : 3
  return (
    <div role="status" className="space-y-3.5 rounded-2xl border border-line px-5 py-4">
      <strong className="block break-words">{t(`setup.documents.${item.state}`, { name: item.name })}</strong>
      <ol className="flex gap-2.5">
        {(['step1', 'step2', 'step3'] as const).map((key, index) => (
          <li key={key} className={cx('min-w-0 flex-1 transition-opacity', index > done && 'opacity-50')}>
            <span aria-hidden className={cx('block h-2 rounded-full transition-colors duration-300', index < done ? 'bg-mood-happy' : 'bg-line-strong', reading && index === done && 'animate-shimmer')} />
            <span className="mt-1.5 block text-[13px] font-semibold">{t(`setup.documents.${key}`)}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** The text the assistant reads, with the part of the last answer marked in it. */
function OpenDocument({ profileId, document, answer, onDeleted }: { profileId: string; document: KnowledgeDocument; answer: Answer | undefined; onDeleted: () => Promise<void> }) {
  const toast = useToast()
  const [asking, setAsking] = useState(false)
  const full = useDocumentQuery(profileId, document.id)
  const remove = useMutation({
    mutationFn: () => unwrap(api.DELETE('/api/v1/profiles/{profile_id}/documents/{document_id}', { params: { path: { profile_id: profileId, document_id: document.id } } })),
    onSuccess: async () => {
      toast.success(t('setup.documents.deleted', { name: document.filename }))
      await onDeleted()
    },
  })
  const text = full.data?.text ?? ''
  const source = answer?.source?.documentId === document.id ? answer.source : null
  const parts = source && markedIn(text, bestSentence(source.text, answer?.reply ?? ''))

  const mark = useRef<HTMLElement>(null)
  useEffect(() => {
    mark.current?.scrollIntoView?.({ block: 'nearest' })
  }, [source, text])

  return (
    <Card title={<span className="break-words">{document.filename}</span>} description={t('setup.documents.text')}>
      {full.isPending && <Loading rows={2} />}
      {full.isError && <ErrorState error={full.error} onRetry={() => void full.refetch()} />}
      {full.data && (
        <div tabIndex={0} role="region" aria-label={document.filename} className="max-h-96 overflow-y-auto rounded-xl bg-surface-2 p-4 leading-relaxed break-words whitespace-pre-line">
          {parts ? (
            <>
              {parts[0]}
              <mark ref={mark} className="animate-fade-in rounded-md bg-warn-soft px-1 text-ink ring-2 ring-warn-line">
                {parts[1]}
              </mark>
              {parts[2]}
            </>
          ) : (
            text || t('setup.documents.empty')
          )}
        </div>
      )}
      <div className="mt-4">
        {asking ? (
          <div role="alert" className="rounded-[14px] bg-bad-soft px-4 py-3.5">
            <strong className="break-words">{t('setup.documents.deleteAsk', { name: document.filename })}</strong>
            <p className="mt-0.5 mb-3 text-ink-2">{t('setup.documents.deleteDetail')}</p>
            {remove.isError && <p className="mb-3 font-semibold text-bad">{errorText(remove.error)}</p>}
            <div className="flex flex-wrap gap-2">
              <Button variant="danger" loading={remove.isPending} onClick={() => remove.mutate()}>
                {t('setup.documents.deleteNow')}
              </Button>
              <Button variant="secondary" onClick={() => setAsking(false)}>
                {t('common.keepIt')}
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="secondary" onClick={() => setAsking(true)}>
            {t('setup.documents.delete')}
          </Button>
        )}
      </div>
    </Card>
  )
}
