import { useQuery } from '@tanstack/react-query'

import { api, ApiError, unwrap, type Schemas } from './client'

export type Profile = Schemas['ProfileOut']
export type ProfileSummary = Schemas['ProfileSummary']
export type Escalation = Schemas['EscalationOut']

export function useProfilesQuery() {
  return useQuery({ queryKey: ['profiles'], queryFn: () => unwrap(api.GET('/api/v1/profiles')) })
}

export function useProfileQuery(id: string | null) {
  return useQuery({
    queryKey: ['profile', id],
    queryFn: () => unwrap(api.GET('/api/v1/profiles/{profile_id}', { params: { path: { profile_id: id ?? '' } } })),
    enabled: id !== null,
  })
}

/** Another business's address looks exactly like a missing one (NFR03-02). One that never was
 *  an ID is answered with 422. */
export function isMissing(error: Error | null): boolean {
  return error instanceof ApiError && [404, 422].includes(error.status)
}

/** The numbers and addresses customers reach this business on (read-only for owners). */
export function useChannelsQuery(id: string | null) {
  return useQuery({
    queryKey: ['channels', id],
    queryFn: () => unwrap(api.GET('/api/v1/profiles/{profile_id}/channels', { params: { path: { profile_id: id ?? '' } } })),
    enabled: id !== null,
  })
}

/** Customers waiting for a person, re-asked every minute while a page is open. */
export function useEscalationsQuery(id: string | null) {
  return useQuery({
    queryKey: ['escalations', id, 'open'],
    queryFn: () =>
      unwrap(
        api.GET('/api/v1/profiles/{profile_id}/escalations', {
          params: { path: { profile_id: id ?? '' }, query: { status: 'open', limit: 100 } },
        }),
      ),
    enabled: id !== null,
    refetchInterval: 60_000,
  })
}

/** How many of them, for the menu. Shares the request above. */
export function useWaitingQuery(id: string | null) {
  const { data } = useEscalationsQuery(id)
  return { data: data?.length }
}

/** `live` re-asks every minute, for the home page that stays open on a screen. */
export function useAnalyticsQuery(profileId: string, days: number, live = false) {
  return useQuery({
    queryKey: ['analytics', profileId, days],
    queryFn: () => unwrap(api.GET('/api/v1/profiles/{profile_id}/analytics', { params: { path: { profile_id: profileId }, query: { days } } })),
    refetchInterval: live ? 60_000 : false,
  })
}

/** The complete example a kind of business starts from. */
export function useTemplateQuery(domain: Schemas['Domain'] | null) {
  return useQuery({
    queryKey: ['templates', domain],
    queryFn: () => unwrap(api.GET('/api/v1/profiles/templates/{domain}', { params: { path: { domain: domain ?? 'clinic' } } })),
    enabled: domain !== null,
    staleTime: Infinity,
  })
}
