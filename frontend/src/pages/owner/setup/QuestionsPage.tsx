import { Plus, Trash2 } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

import { useAsk, type Answer } from '../../../api/knowledge'
import { Badge, Button, IconButton, cx } from '../../../components/ui'
import { t } from '../../../i18n'
import type { Config } from '../../../lib/catalog'
import { useProfileDraft } from '../../../lib/useProfileDraft'
import { useProfile } from '../profile-context'
import { AskPanel } from './AskPanel'
import { TextField } from './fields'
import { PreviewTitle, SetupPage } from './SetupPage'

/** What the assistant may say about anything else: policies and ready answers. Asking it a
 *  question lights up the text it used (FR-05-03, FR-05-05, FR-08-04). */
export function QuestionsPage() {
  const profile = useProfile()
  const form = useProfileDraft(profile)
  const { draft, saved, dirty, set } = form
  const { policies = [], faqs = [] } = draft
  const ask = useAsk(profile.id)
  const used = ask.data ? usedIn(saved, ask.data) : null

  const page = useRef<HTMLDivElement>(null)
  const focusLast = useRef<'policy' | 'faq' | null>(null)
  useEffect(() => {
    if (!focusLast.current) return
    const fields = page.current?.querySelectorAll<HTMLElement>(`[data-item="${focusLast.current}"]`)
    const last = fields?.[fields.length - 1]
    const empty = [...(last?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea') ?? [])].find((field) => !field.value)
    empty?.focus()
    focusLast.current = null
  }, [policies.length, faqs.length])
  // Bring the text that was used into view, without stealing the keyboard.
  useEffect(() => {
    if (used) page.current?.querySelector('[data-used]')?.scrollIntoView?.({ block: 'nearest' })
  }, [used])

  function addPolicy() {
    focusLast.current = 'policy'
    set(['policies'], [...policies, { title: '', text: '' }])
  }
  function addQuestion(question = '') {
    focusLast.current = 'faq'
    set(['faqs'], [...faqs, { question, answer: '' }])
  }

  return (
    <SetupPage
      page="questions"
      form={form}
      preview={
        <>
          <PreviewTitle title={t('setup.questions.where')}>{t('setup.questions.whereDetail')}</PreviewTitle>
          {dirty && <p className="text-sm font-semibold text-warn">{t('setup.questions.savedOnly')}</p>}
          <AskPanel ideas={(saved.faqs ?? []).slice(0, 3).map((faq) => faq.question)} asking={ask.isPending} answer={ask.data} error={ask.error} from={fromWords(saved, ask.data)} onAsk={ask.mutate}>
            {ask.data && !ask.data.source && !faqs.some((faq) => faq.question === ask.data.question) && (
              <Button onClick={() => addQuestion(ask.data.question)}>{t('setup.questions.addAnswer')}</Button>
            )}
          </AskPanel>
        </>
      }
    >
      <div ref={page} className="space-y-5">
        <section className="space-y-3">
          <h2 className="text-lg">{t('setup.questions.policies')}</h2>
          {policies.length === 0 && <p className="text-ink-2">{t('setup.questions.noPolicies')}</p>}
          {policies.map((policy, index) => (
            <Item key={index} kind="policy" used={used === `policies.${index}`} name={policy.title} onRemove={() => set(['policies'], policies.filter((item) => item !== policy))}>
              <TextField path={['policies', index, 'title']} label={t('setup.questions.policyTitle')} maxLength={200} />
              <TextField path={['policies', index, 'text']} label={t('setup.questions.policyText')} rows={2} maxLength={4000} />
            </Item>
          ))}
          <Button variant="secondary" icon={<Plus aria-hidden className="size-4" />} onClick={addPolicy}>
            {t('setup.questions.addPolicy')}
          </Button>
        </section>
        <section className="space-y-3 pt-3">
          <h2 className="text-lg">{t('setup.questions.asked')}</h2>
          {faqs.length === 0 && <p className="text-ink-2">{t('setup.questions.noQuestions')}</p>}
          {faqs.map((faq, index) => (
            <Item key={index} kind="faq" used={used === `faqs.${index}`} name={faq.question} onRemove={() => set(['faqs'], faqs.filter((item) => item !== faq))}>
              <TextField path={['faqs', index, 'question']} label={t('setup.questions.question')} maxLength={200} />
              <TextField path={['faqs', index, 'answer']} label={t('setup.questions.answer')} rows={2} maxLength={4000} />
            </Item>
          ))}
          <Button variant="secondary" icon={<Plus aria-hidden className="size-4" />} onClick={() => addQuestion()}>
            {t('setup.questions.addQuestion')}
          </Button>
        </section>
      </div>
    </SetupPage>
  )
}

/** Which policy or question an answer came from. The passages start with their name
 *  (`profile_facts` in the API). */
function usedIn(config: Config, { source }: Answer): string | null {
  if (!source || source.documentId) return null
  const policy = (config.policies ?? []).findIndex((item) => source.text.startsWith(`${item.title} policy:`))
  if (policy >= 0) return `policies.${policy}`
  const faq = (config.faqs ?? []).findIndex((item) => source.text.startsWith(item.question))
  return faq >= 0 ? `faqs.${faq}` : null
}

function fromWords(config: Config, answer: Answer | undefined): string {
  if (!answer?.source) return t('setup.questions.notKnown')
  if (answer.source.documentId) return t('setup.questions.fromDocument', { name: answer.source.filename })
  const [part, index] = usedIn(config, answer)?.split('.') ?? []
  if (!part) return t('setup.questions.fromProfile')
  const name = part === 'policies' ? config.policies?.[Number(index)].title : config.faqs?.[Number(index)].question
  return t('setup.questions.fromHere', { name: name ?? '' })
}

function Item({ kind, used, name, onRemove, children }: { kind: 'policy' | 'faq'; used: boolean; name: string; onRemove: () => void; children: ReactNode }) {
  return (
    <div data-item={kind} data-used={used || undefined} className={cx('relative space-y-3 rounded-2xl border-2 p-4 transition-colors duration-300', used ? 'border-link bg-brand-soft' : 'border-line bg-surface')}>
      <div className="absolute inset-e-2 top-2 flex items-center gap-2">
        {used && <Badge tone="brand">{t('setup.questions.used')}</Badge>}
        <IconButton variant="ghost" size="sm" label={t('common.removeItem', { name: name || (kind === 'policy' ? t('setup.questions.policyTitle') : t('setup.questions.question')) })} onClick={onRemove}>
          <Trash2 aria-hidden className="size-4" />
        </IconButton>
      </div>
      {children}
    </div>
  )
}
