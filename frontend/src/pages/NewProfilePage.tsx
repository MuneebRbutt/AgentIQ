import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, FilePlus2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'

import { api, unwrap, type Schemas } from '../api/client'
import { DomainIcon } from '../components/DomainIcon'
import { ProfileForm } from '../components/editor/ProfileForm'
import { Button, ErrorState, Loading, PageHeader, Skeleton, useToast } from '../components/ui'
import { humanize } from '../lib/format'

type Domain = Schemas['Domain']

// A blank profile with the few settings every business needs, left empty to fill in.
const BLANK = {
  name: '',
  timezone: 'Asia/Karachi',
  currency: 'PKR',
  opening_hours: {},
  services: [],
  resources: [],
  booking_rules: { mode: 'time_slot', slot_minutes: 30, default_duration_minutes: 60, max_party_size: 10 },
  assistant: { greeting: '' },
}

const ABOUT: Record<string, string> = {
  hotel: 'Overnight stays: rooms, check-in and check-out times, nights per stay.',
  restaurant: 'Table bookings by time slot and party size, with a menu to answer from.',
  clinic: 'Appointments with doctors, and the patient details to collect.',
}

export function NewProfilePage() {
  const [start, setStart] = useState<Domain | 'blank' | null>(null)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const toast = useToast()

  const templates = useQuery({
    queryKey: ['templates'],
    queryFn: () => unwrap(api.GET('/api/v1/profiles/templates')),
  })
  const template = useQuery({
    queryKey: ['templates', start],
    queryFn: () => unwrap(api.GET('/api/v1/profiles/templates/{domain}', { params: { path: { domain: start as Domain } } })),
    enabled: start !== null && start !== 'blank',
  })

  const create = useMutation({
    mutationFn: (config: unknown) =>
      unwrap(api.POST('/api/v1/profiles', { body: config as Schemas['BusinessProfileConfig-Input'] })),
    onSuccess: async (profile) => {
      await queryClient.invalidateQueries({ queryKey: ['profiles'] })
      toast.success('Profile created', `${profile.name} is ready. Try it in the test console.`)
      navigate(`/app/profiles/${profile.id}/settings`)
    },
  })

  if (start === null) {
    return (
      <>
        <PageHeader
          level={1}
          title="New business profile"
          description="Start from an example and change what's different, or fill in every section yourself. Nothing is saved until the profile is complete."
        />
        {templates.isError && <ErrorState error={templates.error} onRetry={() => void templates.refetch()} className="mb-4" />}
        <div role="list" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {templates.isPending && [0, 1, 2].map((index) => <Skeleton key={index} className="h-52 rounded-xl" />)}
          {(templates.data ?? []).map((item) => (
            <StartOption
              key={item.domain}
              domain={item.domain}
              title={humanize(item.domain)}
              detail={ABOUT[item.domain] ?? 'An example profile to start from.'}
              example={`Example: ${item.name}`}
              action="Use this template"
              onChoose={() => setStart(item.domain)}
            />
          ))}
          <StartOption
            domain="blank"
            title="Blank"
            detail="Any other kind of service business. You fill in each section yourself."
            example="Empty form"
            action="Start blank"
            onChoose={() => setStart('blank')}
          />
        </div>
      </>
    )
  }

  const initial = start === 'blank' ? BLANK : template.data
  return (
    <>
      <PageHeader
        level={1}
        title={start === 'blank' ? 'New profile' : `New ${start} profile`}
        description="Every field is checked as you type. Create stays blocked until nothing is missing."
        actions={
          <Button variant="ghost" icon={<ArrowLeft aria-hidden className="size-4" />} onClick={() => setStart(null)}>
            Choose another start
          </Button>
        }
      />
      {template.isError && <ErrorState error={template.error} onRetry={() => void template.refetch()} />}
      {initial ? (
        <ProfileForm isNew initial={initial} saveLabel="Create profile" onSave={async (draft) => void (await create.mutateAsync(draft))} />
      ) : (
        !template.isError && <Loading label="Loading the template…" />
      )}
    </>
  )
}

function StartOption({
  domain,
  title,
  detail,
  example,
  action,
  onChoose,
}: {
  domain: string
  title: string
  detail: string
  example: string
  action: string
  onChoose: () => void
}) {
  return (
    <div role="listitem" className="group flex flex-col rounded-xl border border-line bg-surface p-5 shadow-card transition-[border-color,box-shadow] focus-within:border-brand hover:border-line-strong hover:shadow-pop">
      {domain === 'blank' ? (
        <span aria-hidden className="grid size-12 place-items-center rounded-xl border border-dashed border-line-strong text-ink-3">
          <FilePlus2 className="size-6" />
        </span>
      ) : (
        <DomainIcon domain={domain} size="lg" />
      )}
      <h2 className="mt-4 text-[15px] font-semibold text-ink">{title}</h2>
      <p className="mt-1 flex-1 text-[13px] leading-5 text-ink-2">{detail}</p>
      <p className="mt-3 truncate text-xs text-ink-3">{example}</p>
      <Button variant={domain === 'blank' ? 'secondary' : 'primary'} className="mt-4 w-full" onClick={onChoose}>
        {action}
      </Button>
    </div>
  )
}
