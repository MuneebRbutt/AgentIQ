import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CloudUpload, FileText, FileUp, Sparkles, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import type { DragEvent, FormEvent } from 'react'

import { api, unwrap, upload, type Schemas } from '../../api/client'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Drawer,
  EmptyState,
  ErrorState,
  IconButton,
  Loading,
  Notice,
  PageHeader,
  Skeleton,
  StatusPill,
  TD,
  Table,
  Textarea,
  cx,
  useToast,
} from '../../components/ui'
import { formatBytes, formatRelative } from '../../lib/format'
import { errorText } from '../../lib/status'
import { useProfile } from './useProfile'

const EXTENSIONS = ['.pdf', '.docx', '.txt', '.md']
const ACCEPT = EXTENSIONS.join(',')

type Document = Schemas['DocumentOut']

function isSupported(file: File): boolean {
  return EXTENSIONS.some((extension) => file.name.toLowerCase().endsWith(extension))
}

/** Documents the assistant answers from, and a box to check what it would say
 *  (FR-05, FR-08-04 "knowledge resources"). */
export function KnowledgePage() {
  const profile = useProfile()
  const queryClient = useQueryClient()
  const toast = useToast()
  const key = ['documents', profile.id]
  const [deleting, setDeleting] = useState<Document | null>(null)
  const [viewing, setViewing] = useState<Document | null>(null)

  const documents = useQuery({
    queryKey: key,
    queryFn: () => unwrap(api.GET('/api/v1/profiles/{profile_id}/documents', { params: { path: { profile_id: profile.id } } })),
  })

  const add = useMutation({
    mutationFn: (file: File) => upload<Schemas['UploadOut']>(`/api/v1/profiles/${profile.id}/documents`, file),
    onSuccess: async (document, file) => {
      toast.success(`${file.name} ${document.replaced ? 'replaced' : 'is ready'}`, `Split into ${document.chunk_count} passages. The assistant can answer from it now.`)
      await queryClient.invalidateQueries({ queryKey: key })
    },
    onError: (error, file) => toast.error(`${file.name} wasn't added`, errorText(error)),
  })

  const remove = useMutation({
    mutationFn: (documentId: string) =>
      unwrap(
        api.DELETE('/api/v1/profiles/{profile_id}/documents/{document_id}', {
          params: { path: { profile_id: profile.id, document_id: documentId } },
        }),
      ),
    onSuccess: async () => {
      toast.success(`${deleting?.filename ?? 'Document'} deleted`, 'The assistant no longer answers from it.')
      setDeleting(null)
      await queryClient.invalidateQueries({ queryKey: key })
    },
  })

  async function addFiles(files: File[]) {
    for (const file of files) {
      if (!isSupported(file)) {
        toast.error(`${file.name} can't be used`, 'Upload a PDF, Word (.docx), text or Markdown file.')
        continue
      }
      await add.mutateAsync(file).catch(() => undefined)
    }
  }

  return (
    <>
      <PageHeader title="Knowledge" description="Menus, price lists, policies and guides. The assistant answers customers' questions from these and from the profile." />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-5">
          <DropZone busy={add.isPending} onFiles={(files) => void addFiles(files)} />
          <Card flush title="Documents" description={documents.data ? `${documents.data.length} file${documents.data.length === 1 ? '' : 's'}` : undefined}>
            {documents.isPending && <Loading className="p-5" />}
            {documents.isError && <ErrorState className="m-5" error={documents.error} onRetry={() => void documents.refetch()} />}
            {documents.data?.length === 0 && (
              <EmptyState compact icon={<FileText />} title="No documents yet">
                Drop a menu, price list or policy above. Uploading a file with the same name replaces the old one.
              </EmptyState>
            )}
            {documents.data && documents.data.length > 0 && (
              <Table head={['File', 'Status', 'Size', 'Updated', '']} label="Knowledge documents">
                {documents.data.map((document) => (
                  <tr key={document.id} className="hover:bg-surface-2/50">
                    <td className={TD}>
                      <button type="button" onClick={() => setViewing(document)} className="flex items-center gap-2.5 text-left font-medium text-ink hover:text-brand-ink dark:hover:text-brand">
                        <FileTypeIcon name={document.filename} />
                        {document.filename}
                      </button>
                    </td>
                    <td className={TD}>
                      <StatusPill status="completed" label={`Indexed, ${document.chunk_count} passages`} />
                    </td>
                    <td className={cx(TD, 'text-ink-2 tabular-nums')}>{formatBytes(document.size_bytes)}</td>
                    <td className={cx(TD, 'text-ink-2')}>{formatRelative(document.updated_at)}</td>
                    <td className={cx(TD, 'text-right')}>
                      <IconButton label={`Delete ${document.filename}`} size="sm" onClick={() => setDeleting(document)}>
                        <Trash2 aria-hidden className="size-4" />
                      </IconButton>
                    </td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>
        </div>
        <AskBox profileId={profile.id} hasDocuments={(documents.data?.length ?? 0) > 0} />
      </div>
      <ConfirmDialog
        open={deleting !== null}
        title={`Delete ${deleting?.filename ?? 'this document'}?`}
        description="The assistant stops answering from it straight away. You can upload it again later."
        confirmLabel="Delete document"
        busy={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id)}
        onCancel={() => setDeleting(null)}
      />
      {remove.isError && <Notice className="mt-4">{errorText(remove.error)}</Notice>}
      <DocumentDrawer profileId={profile.id} document={viewing} onClose={() => setViewing(null)} />
    </>
  )
}

function FileTypeIcon({ name }: { name: string }) {
  const extension = name.split('.').pop()?.toUpperCase() ?? ''
  return (
    <span aria-hidden className="grid h-8 w-7 shrink-0 place-items-center rounded-md border border-line bg-surface-2 text-[8.5px] font-bold text-ink-3">
      {extension.slice(0, 4)}
    </span>
  )
}

function DropZone({ busy, onFiles }: { busy: boolean; onFiles: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)

  function onDrop(event: DragEvent) {
    event.preventDefault()
    setOver(false)
    onFiles([...event.dataTransfer.files])
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
      className={cx(
        'relative flex flex-col items-center rounded-xl border-2 border-dashed px-6 py-9 text-center transition-colors',
        over ? 'border-brand bg-brand-soft/60' : 'border-line-strong bg-surface',
      )}
    >
      <span className={cx('grid size-12 place-items-center rounded-xl transition-colors', over ? 'bg-brand text-on-brand' : 'bg-surface-2 text-ink-3')}>
        {busy ? <FileUp aria-hidden className="size-6 animate-bounce" /> : <CloudUpload aria-hidden className="size-6" />}
      </span>
      <p className="mt-3 text-sm font-medium text-ink">{busy ? 'Reading and indexing…' : over ? 'Drop to upload' : 'Drag files here to upload'}</p>
      <p className="mt-1 text-[13px] text-ink-3">PDF, Word (.docx), text or Markdown. A file with the same name replaces the old one.</p>
      <input
        ref={input}
        type="file"
        multiple
        accept={ACCEPT}
        className="sr-only"
        aria-label="Choose a document to upload"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])]
          if (files.length) onFiles(files)
          e.target.value = ''
        }}
      />
      <Button variant="secondary" className="mt-4" loading={busy} onClick={() => input.current?.click()}>
        Upload a document
      </Button>
    </div>
  )
}

type Source = { filename?: string; chunk_index?: number; score?: number }

/** Ask what the Knowledge agent would answer, with the passages it used. */
function AskBox({ profileId, hasDocuments }: { profileId: string; hasDocuments: boolean }) {
  const [question, setQuestion] = useState('')
  const ask = useMutation({
    mutationFn: (text: string) =>
      unwrap(api.POST('/api/v1/profiles/{profile_id}/knowledge/ask', { params: { path: { profile_id: profileId } }, body: { question: text } })),
  })
  const rawSources = ask.data?.data?.sources
  const sources = (Array.isArray(rawSources) ? rawSources : []) as Source[]

  function submit(event: FormEvent) {
    event.preventDefault()
    if (question.trim()) ask.mutate(question.trim())
  }

  return (
    <Card title="Ask a question" description="Check what the Knowledge agent finds before a customer asks." className="self-start xl:sticky xl:top-20">
      <form onSubmit={submit} className="space-y-3">
        <label htmlFor="knowledge-question" className="sr-only">
          Question
        </label>
        <Textarea
          id="knowledge-question"
          rows={3}
          maxLength={1000}
          value={question}
          placeholder="Do you have vegetarian options?"
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit(e)
          }}
        />
        <Button type="submit" className="w-full" loading={ask.isPending} disabled={!question.trim()} icon={<Sparkles aria-hidden className="size-4" />}>
          Ask
        </Button>
      </form>
      {!hasDocuments && !ask.data && <p className="mt-3 text-xs text-ink-3">It also answers from the profile&apos;s policies and FAQs.</p>}
      {ask.isError && <Notice className="mt-4">{errorText(ask.error)}</Notice>}
      {ask.isPending && (
        <div className="mt-4 space-y-2">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      )}
      {ask.data && !ask.isPending && (
        <div className="mt-4 animate-fade-in rounded-xl border border-line bg-surface-2/60 p-4">
          <div className="mb-2 flex items-center gap-2">
            <Sparkles aria-hidden className="size-4 text-brand" />
            <StatusPill status={ask.data.status} label={ask.data.status === 'completed' ? 'Answered' : undefined} />
          </div>
          <p className="text-[13px] leading-6 whitespace-pre-wrap text-ink">{ask.data.message}</p>
          {sources.length > 0 && (
            <div className="mt-3 border-t border-line pt-3">
              <p className="mb-1.5 text-xs text-ink-3">From</p>
              <ul className="flex flex-wrap gap-1.5">
                {sources.map((source, index) => (
                  <li key={index}>
                    <Badge>
                      {source.filename ?? 'Profile'} #{(source.chunk_index ?? 0) + 1}
                      {typeof source.score === 'number' && <span className="text-ink-3">{Math.round(source.score * 100)}%</span>}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Card>
  )
}

/** The text the assistant reads from one document. */
function DocumentDrawer({ profileId, document, onClose }: { profileId: string; document: Document | null; onClose: () => void }) {
  const text = useQuery({
    queryKey: ['document', profileId, document?.id],
    queryFn: () =>
      unwrap(
        api.GET('/api/v1/profiles/{profile_id}/documents/{document_id}', {
          params: { path: { profile_id: profileId, document_id: document?.id ?? '' } },
        }),
      ),
    enabled: document !== null,
  })
  return (
    <Drawer open={document !== null} onClose={onClose} title={document?.filename ?? ''} description="The text the assistant reads from this file.">
      {text.isPending && <Loading rows={6} />}
      {text.isError && <ErrorState error={text.error} onRetry={() => void text.refetch()} />}
      {text.data && <pre className="font-sans text-[13px] leading-6 whitespace-pre-wrap text-ink-2">{text.data.text}</pre>}
    </Drawer>
  )
}
