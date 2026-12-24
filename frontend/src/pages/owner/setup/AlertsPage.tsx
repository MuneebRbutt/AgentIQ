import { Bell, X } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'

import { Button, Card, Field, Notice, cx } from '../../../components/ui'
import { t } from '../../../i18n'
import type { Config } from '../../../lib/catalog'
import { useProfileDraft } from '../../../lib/useProfileDraft'
import { useProfile } from '../profile-context'
import { Count, Slider, TextField } from './fields'
import { PreviewTitle, SetupPage } from './SetupPage'

const LEAST = 50
const MOST = 95

/** When a person takes over, who hears about it and what the caller is told (FR-06-04). */
export function AlertsPage() {
  const form = useProfileDraft(useProfile())
  const { draft, set } = form
  const rules = draft.escalation
  const sure = Math.round((rules?.negative_sentiment_threshold ?? 0.7) * 100)

  return (
    <SetupPage page="alerts" form={form} preview={<WouldReach config={draft} sure={sure} />}>
      <Card title={t('setup.alerts.soon')}>
        <div className="space-y-5">
          <Slider
            label={t('setup.alerts.upset')}
            shown={sure < 65 ? t('setup.alerts.early') : sure < 85 ? t('setup.alerts.balanced') : t('setup.alerts.certain')}
            value={sure}
            min={Math.min(LEAST, sure)}
            max={Math.max(MOST, sure)}
            step={5}
            ends={[t('setup.alerts.early'), t('setup.alerts.certain')]}
            onChange={(percent) => set(['escalation', 'negative_sentiment_threshold'], percent / 100)}
          />
          <Count path={['escalation', 'negative_turns_in_a_row']} label={t('setup.alerts.inARow')} hint={t('setup.alerts.inARowHint')} min={2} max={10} />
          <Count path={['escalation', 'max_clarification_attempts']} label={t('setup.alerts.askAgain')} hint={t('setup.alerts.askAgainHint')} min={1} max={10} />
        </div>
      </Card>
      <Card title={t('setup.alerts.words')}>
        <Words words={rules?.keywords ?? []} onChange={(words) => set(['escalation', 'keywords'], words)} />
      </Card>
      <Card title={t('setup.alerts.who')}>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField path={['escalation', 'notify_phone']} label={t('setup.alerts.text')} type="tel" optional />
            <TextField path={['escalation', 'notify_email']} label={t('setup.alerts.email')} type="email" optional />
          </div>
          {!rules?.notify_phone && !rules?.notify_email && <Notice tone="warn">{t('setup.alerts.nobody')}</Notice>}
          <TextField path={['escalation', 'transfer_phone']} label={t('setup.alerts.through')} hint={t('setup.alerts.throughHint')} type="tel" optional />
          <TextField path={['escalation', 'handoff_message']} label={t('setup.alerts.says')} rows={3} maxLength={4000} />
        </div>
      </Card>
    </SetupPage>
  )
}

function Words({ words, onChange }: { words: string[]; onChange: (words: string[]) => void }) {
  const [word, setWord] = useState('')
  function add(event: FormEvent) {
    event.preventDefault()
    const next = word.trim()
    if (next && !words.some((item) => item.toLowerCase() === next.toLowerCase())) onChange([...words, next])
    setWord('')
  }
  return (
    <div className="space-y-4">
      {words.length === 0 && <p className="text-ink-2">{t('setup.alerts.noWords')}</p>}
      <ul className="flex flex-wrap gap-2">
        {words.map((item) => (
          <li key={item} className="inline-flex items-center rounded-full bg-surface-3 ps-3.5 text-sm font-semibold">
            {item}
            <button type="button" aria-label={t('common.removeItem', { name: item })} onClick={() => onChange(words.filter((other) => other !== item))} className="grid size-11 place-items-center rounded-full text-ink-2 hover:text-ink">
              <X aria-hidden className="size-4" />
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="flex items-end gap-2">
        <Field label={t('setup.alerts.addWord')} className="flex-1">
          {(props) => <input {...props} maxLength={200} value={word} onChange={(event) => setWord(event.target.value)} />}
        </Field>
        <Button type="submit" variant="secondary" disabled={!word.trim()}>
          {t('common.add')}
        </Button>
      </form>
    </div>
  )
}

/** Example messages against these rules, the same way the assistant weighs them (`assess`
 *  in the API): a listed word always alerts, anger only when it is sure enough. */
function WouldReach({ config, sure }: { config: Config; sure: number }) {
  const rules = config.escalation
  const word = rules?.keywords?.[0]
  const examples: { text: string; percent: number; word?: string }[] = [
    { text: t('setup.alerts.examples.mild'), percent: 55 },
    { text: t('setup.alerts.examples.medium'), percent: 72 },
    { text: t('setup.alerts.examples.strong'), percent: 96 },
    ...(word ? [{ text: t('setup.alerts.examples.word', { word }), percent: 0, word }] : []),
  ]
  const alerts = examples.filter((example) => example.word || example.percent >= sure).length
  const phone = rules?.transfer_phone
  return (
    <>
      <PreviewTitle title={t('setup.alerts.reach')}>{t('setup.alerts.reachDetail')}</PreviewTitle>
      <p>
        <span className="font-display text-[44px] leading-none font-bold">{t('setup.alerts.count', { count: alerts, all: examples.length })}</span> <span className="text-ink-2">{t('setup.alerts.countDetail')}</span>
      </p>
      <ul className="space-y-3">
        {examples.map((example) => {
          const hit = !!example.word || example.percent >= sure
          return (
            <li key={example.text} className={cx('rounded-2xl border-2 px-4 py-3.5 transition-colors duration-300', hit ? 'border-bad-fill bg-bad-soft' : 'border-line bg-surface')}>
              <p className="font-quote text-xl leading-tight italic">“{example.text}”</p>
              <p className={cx('mt-1.5 flex items-center gap-2 text-[13.5px] font-bold', hit ? 'text-bad' : 'text-ink-2')}>
                {hit && <Bell aria-hidden className="size-4 shrink-0" />}
                {example.word ? t('setup.alerts.byWord', { word: example.word }) : t(hit ? 'setup.alerts.bySound' : 'setup.alerts.carriesOn', { percent: example.percent })}
              </p>
            </li>
          )
        })}
      </ul>
      <div role="status" className={cx('rounded-2xl border border-line px-4 py-3.5 transition-colors', phone ? 'bg-good-soft' : 'bg-surface')}>
        <strong>{t('setup.alerts.onCall')}</strong>
        <p className="text-ink-2">{phone ? t('setup.alerts.rings', { phone }) : t('setup.alerts.ends')}</p>
      </div>
    </>
  )
}
