import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'

import type { Answer } from '../../../api/knowledge'
import { Button, Input, Notice, choice, cx } from '../../../components/ui'
import { t } from '../../../i18n'
import { errorText } from '../../../lib/status'
import { Talk } from './SetupPage'

/** Asks the assistant a question about the business and shows what it would say, and from
 *  where. The questions are really answered by it, from what is saved (FR-08-02). */
export function AskPanel({
  ideas,
  asking,
  answer,
  error,
  from,
  onAsk,
  children,
}: {
  ideas: string[]
  asking: boolean
  answer: Answer | undefined
  error: unknown
  /** The words for where the answer came from. */
  from: string
  onAsk: (question: string) => void
  children?: ReactNode
}) {
  const [question, setQuestion] = useState('')
  function submit(event: FormEvent) {
    event.preventDefault()
    if (question.trim() && !asking) onAsk(question.trim())
  }
  return (
    <>
      {ideas.length > 0 && (
        <div className="flex flex-col items-start gap-2">
          {ideas.map((idea) => (
            <button key={idea} type="button" aria-pressed={answer?.question === idea} disabled={asking} onClick={() => onAsk(idea)} className={choice(answer?.question === idea, 'text-start whitespace-normal!')}>
              {idea}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={submit} className="flex gap-2">
        <Input aria-label={t('setup.questions.placeholder')} placeholder={t('setup.questions.placeholder')} maxLength={1000} value={question} onChange={(event) => setQuestion(event.target.value)} />
        <Button type="submit" variant="secondary" disabled={!question.trim()} loading={asking}>
          {t('setup.questions.ask')}
        </Button>
      </form>
      {error != null && <Notice>{errorText(error)}</Notice>}
      {answer && (
        <div className={cx('space-y-3 transition-opacity', asking && 'opacity-50')}>
          <Talk ask={answer.question} reply={answer.reply} />
          <p className={cx('rounded-xl px-3.5 py-2.5 text-sm font-bold break-words', answer.source ? 'bg-good-soft text-good' : 'bg-bad-soft text-bad')}>{from}</p>
          {children}
        </div>
      )}
    </>
  )
}
