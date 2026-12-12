import { useQuery } from '@tanstack/react-query'

import { api, unwrap, type Schemas } from './client'

export type Profile = Schemas['ProfileOut']
export type ProfileSummary = Schemas['ProfileSummary']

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

/** `live` re-asks every minute, for the overview that stays open on a screen. */
export function useAnalyticsQuery(profileId: string, days: number, enabled = true, live = false) {
  return useQuery({
    queryKey: ['analytics', profileId, days],
    queryFn: () =>
      unwrap(
        api.GET('/api/v1/profiles/{profile_id}/analytics', {
          params: { path: { profile_id: profileId }, query: { days } },
        }),
      ),
    enabled,
    refetchInterval: live ? 60_000 : false,
  })
}
