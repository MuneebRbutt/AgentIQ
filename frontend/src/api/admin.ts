import { useQuery } from '@tanstack/react-query'

import { adminApi } from './admin-client'
import { unwrap } from './client'

/** The figures of the whole platform; also feeds the count in the admin menu. */
export function useOverviewQuery(enabled = true) {
  return useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: () => unwrap(adminApi.GET('/api/v1/admin/overview')),
    enabled,
    refetchInterval: 60_000,
  })
}
