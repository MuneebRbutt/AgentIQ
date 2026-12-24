import { useMutation, useQuery } from '@tanstack/react-query'

import { t } from '../i18n'
import { api, unwrap, type Schemas } from './client'

export type KnowledgeDocument = Schemas['DocumentOut']

export function useDocumentsQuery(profileId: string) {
  return useQuery({
    queryKey: ['documents', profileId],
    queryFn: () => unwrap(api.GET('/api/v1/profiles/{profile_id}/documents', { params: { path: { profile_id: profileId } } })),
  })
}

/** One document with the text that was read from it. */
export function useDocumentQuery(profileId: string, documentId: string | null) {
  return useQuery({
    queryKey: ['documents', profileId, documentId],
    queryFn: () =>
      unwrap(api.GET('/api/v1/profiles/{profile_id}/documents/{document_id}', { params: { path: { profile_id: profileId, document_id: documentId ?? '' } } })),
    enabled: documentId !== null,
  })
}

/** Where an answer came from: a document, or the settings of the business itself. */
export type Source = { documentId: string | null; filename: string; text: string }
export type Answer = { question: string; reply: string; source: Source | null }

const SETTINGS = 'business profile'

/** What the assistant would answer, from what is saved (FR-05-03, FR-05-05). */
export function useAsk(profileId: string) {
  return useMutation({
    mutationFn: async (question: string): Promise<Answer> => {
      const result = await unwrap(api.POST('/api/v1/profiles/{profile_id}/knowledge/ask', { params: { path: { profile_id: profileId } }, body: { question } }))
      if (result.status !== 'completed') return { question, reply: t('setup.noInfo'), source: null }
      return { question, reply: result.message, source: sourceOf(result.data) }
    },
  })
}

function sourceOf(data: Record<string, unknown> = {}): Source | null {
  const sources = Array.isArray(data.sources) ? (data.sources as { document_id?: string; filename?: string; text?: string }[]) : []
  const used = sources[typeof data.used === 'number' ? data.used : 0]
  if (!used) return null
  const filename = used.filename ?? ''
  return { documentId: filename === SETTINGS ? null : (used.document_id ?? null), filename, text: used.text ?? '' }
}
