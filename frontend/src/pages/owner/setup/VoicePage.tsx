import { Play, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { EqBars } from '../../../components/EqBars'
import { Card, choice, cx } from '../../../components/ui'
import { language, locale, t, tn } from '../../../i18n'
import { useProfileDraft } from '../../../lib/useProfileDraft'
import { useProfile } from '../profile-context'
import { TextField } from './fields'
import { PreviewTitle, SetupPage, Talk } from './SetupPage'

// The style is read by the model, so it is saved in English whatever the screen says.
const TONES = { calm: 'calm and reassuring', professional: 'warm and professional', friendly: 'relaxed and friendly', brief: 'short and direct' } as const
type Tone = keyof typeof TONES
const WORDS_PER_SECOND = 2.6

/** The first words and the way of speaking (FR-08-04, analysis AS-11). */
export function VoicePage() {
  const form = useProfileDraft(useProfile())
  const { draft, set } = form
  const { greeting, tone = TONES.professional } = draft.assistant
  const known = (Object.keys(TONES) as Tone[]).find((key) => TONES[key] === tone)
  const [own, setOwn] = useState(!known)
  const words = greeting.split(/\s+/).filter(Boolean)
  const chosen = own ? undefined : known

  return (
    <SetupPage
      page="voice"
      form={form}
      preview={
        <>
          <PreviewTitle title={t('setup.voice.hear')}>{t('setup.voice.hearDetail')}</PreviewTitle>
          <Greeting key={greeting} words={words} />
          <h3>{t('setup.voice.sameReply')}</h3>
          {chosen ? <Talk ask={t('setup.voice.sampleAsk')} reply={t(`setup.voice.tones.${chosen}.sample`)} /> : <p className="text-sm text-ink-2">{t('setup.voice.tryOwn')}</p>}
        </>
      }
    >
      <Card title={t('setup.voice.greeting')}>
        <TextField path={['assistant', 'greeting']} label={t('setup.voice.first')} hint={tn('setup.voice.seconds', Math.max(1, Math.round(words.length / WORDS_PER_SECOND)))} rows={3} maxLength={4000} />
      </Card>
      <Card title={t('setup.voice.style')}>
        <div role="group" aria-label={t('setup.voice.style')} className="flex flex-wrap gap-2">
          {(Object.keys(TONES) as Tone[]).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={chosen === key}
              className={choice(chosen === key)}
              onClick={() => {
                setOwn(false)
                set(['assistant', 'tone'], TONES[key])
              }}
            >
              {t(`setup.voice.tones.${key}.name`)}
            </button>
          ))}
          <button type="button" aria-pressed={own} className={choice(own)} onClick={() => setOwn(true)}>
            {t('setup.voice.own')}
          </button>
        </div>
        {own && <TextField path={['assistant', 'tone']} label={t('setup.voice.ownLabel')} hint={t('setup.voice.ownHint')} maxLength={200} className="mt-4" />}
      </Card>
      <Card title={t('setup.voice.extra')}>
        <TextField path={['assistant', 'extra_instructions']} label={t('setup.voice.extraLabel')} hint={t('setup.voice.extraHint')} rows={3} maxLength={2000} optional />
      </Card>
    </SetupPage>
  )
}

/** Says the greeting aloud with the computer's own voice, so a clumsy sentence is heard
 *  before a customer hears it. */
function Greeting({ words }: { words: string[] }) {
  const [spoken, setSpoken] = useState(words.length)
  const [speaking, setSpeaking] = useState(false)
  const timer = useRef<ReturnType<typeof setInterval>>(undefined)

  function stop() {
    clearInterval(timer.current)
    window.speechSynthesis?.cancel()
    setSpeaking(false)
    setSpoken(words.length)
  }
  useEffect(
    () => () => {
      clearInterval(timer.current)
      window.speechSynthesis?.cancel()
    },
    [],
  )

  function play() {
    if (speaking) return stop()
    setSpeaking(true)
    setSpoken(0)
    let count = 0
    timer.current = setInterval(() => {
      count += 1
      setSpoken(Math.min(count, words.length))
      if (count >= words.length && !('speechSynthesis' in window)) stop()
    }, 1000 / WORDS_PER_SECOND)
    if (!('speechSynthesis' in window)) return
    const speech = new SpeechSynthesisUtterance(words.join(' '))
    speech.lang = locale ?? language
    speech.onend = stop
    speech.onerror = stop
    window.speechSynthesis.speak(speech)
  }

  return (
    <div className="space-y-[18px] rounded-[20px] bg-[#0b1020] p-6 text-white">
      <span className={cx('block text-[#9db8ff] transition-opacity', speaking ? 'opacity-100' : 'opacity-35 [&_i]:animate-none [&_i]:scale-y-[0.35]')}>
        <EqBars count={20} />
      </span>
      <p className="font-quote text-[27px] leading-tight break-words italic">
        {words.slice(0, spoken).join(' ')} <span className="text-[#8b96b5]">{words.slice(spoken).join(' ')}</span>
      </p>
      <button type="button" onClick={play} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-[18px] text-sm font-bold text-[#0b1020]">
        {speaking ? <Square aria-hidden className="size-3 fill-current" /> : <Play aria-hidden className="size-3 fill-current" />}
        {speaking ? t('setup.voice.playing') : t('setup.voice.play')}
      </button>
      <p className="text-[13px] text-[#c3cbe0]">{t('setup.voice.computer')}</p>
    </div>
  )
}
