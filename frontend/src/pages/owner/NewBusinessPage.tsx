import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router'

import { api, unwrap } from '../../api/client'
import { useTemplateQuery } from '../../api/profiles'
import { Bubble } from '../../components/conversation/Bubble'
import { BackLink, Button, Card, ErrorState, Field, Loading, Notice, PageHeader, choice, useToast } from '../../components/ui'
import { t, tn } from '../../i18n'
import { byNight, type Config } from '../../lib/catalog'
import { at } from '../../lib/nav'
import { errorText } from '../../lib/status'
import { fromTemplate, startsWith, type Kind } from '../../lib/templates'

const KINDS: Kind[] = ['clinic', 'hotel', 'restaurant']

/** A new business from an example: pick the kind, give it a name, and see at once what that
 *  brings (FR-08-04, NFR02). Everything else is filled in afterwards, step by step. */
export function NewBusinessPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const toast = useToast()
  const [kind, setKind] = useState<Kind>('clinic')
  const [name, setName] = useState('')
  const [tried, setTried] = useState(false)
  const template = useTemplateQuery(kind)
  const create = useMutation({
    mutationFn: (config: Config) => unwrap(api.POST('/api/v1/profiles', { body: config })),
    onSuccess: async (profile) => {
      await queryClient.invalidateQueries({ queryKey: ['profiles'] })
      toast.success(t('businesses.created', { name: profile.name }))
      void navigate(at(profile.id))
    },
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    setTried(true)
    if (!name.trim() || !template.data) return
    create.mutate(fromTemplate(template.data, name.trim(), Intl.DateTimeFormat().resolvedOptions().timeZone || template.data.timezone))
  }

  return (
    <>
      <PageHeader back={<BackLink to="/app?all">{t('businesses.title')}</BackLink>} title={t('businesses.add')} description={t('businesses.addDetail')} />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <form noValidate onSubmit={submit} className="space-y-5">
          <Card title={t('businesses.whatKind')}>
            <div role="group" aria-label={t('businesses.whatKind')} className="flex flex-wrap gap-2">
              {KINDS.map((item) => (
                <button key={item} type="button" aria-pressed={item === kind} className={choice(item === kind)} onClick={() => setKind(item)}>
                  {t(`businesses.kind.${item}`)}
                </button>
              ))}
            </div>
          </Card>
          <Card title={t('businesses.whatName')}>
            <div className="space-y-4">
              <Field label={t('businesses.name')} errors={tried && !name.trim() ? [t('businesses.nameMissing')] : []}>
                {(props) => <input {...props} maxLength={200} autoComplete="organization" value={name} onChange={(event) => setName(event.target.value)} />}
              </Field>
              {create.isError && <Notice>{errorText(create.error)}</Notice>}
              <Button type="submit" loading={create.isPending} disabled={!template.data}>
                {create.isPending ? t('businesses.creating') : t('businesses.create')}
              </Button>
            </div>
          </Card>
        </form>
        <section aria-label={t('businesses.startWith')} className="space-y-[18px] rounded-3xl border border-line bg-surface-2 p-6">
          <div>
            <h2 className="text-[22px]">{t('businesses.startWith')}</h2>
            <p className="text-ink-2">{t('businesses.startDetail')}</p>
          </div>
          {template.isPending && <Loading rows={3} />}
          {template.isError && <ErrorState error={template.error} onRetry={() => void template.refetch()} />}
          {template.data && <Brings template={template.data} />}
          <h3>{t('businesses.example')}</h3>
          <div className="flex flex-col gap-3">
            <Bubble who={t('conversations.customer')}>{t(`businesses.exampleOf.${kind}.ask`)}</Bubble>
            <Bubble who="AgentIQ" ours>
              {t(`businesses.exampleOf.${kind}.reply`)}
            </Bubble>
          </div>
        </section>
      </div>
    </>
  )
}

function Brings({ template }: { template: Config }) {
  const start = startsWith(template)
  const lines = [
    tn('businesses.services', template.services.length, { names: start.services }),
    t('businesses.resources', { names: start.resources }),
    byNight(template) ? start.hours : tn('businesses.hours', Number(start.hours)),
    start.reminders,
  ]
  return (
    <ul className="space-y-3">
      {lines.filter(Boolean).map((line) => (
        <li key={line} className="flex gap-2.5">
          <Check aria-hidden strokeWidth={3} className="mt-1 size-4 shrink-0 text-good" />
          {line}
        </li>
      ))}
    </ul>
  )
}
