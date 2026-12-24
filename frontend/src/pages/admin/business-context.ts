import { useOutletContext } from 'react-router'

import type { AdminBusinessDetail } from '../../api/admin'

/** The business that is open, loaded once by AdminBusinessLayout. */
export function useBusiness(): AdminBusinessDetail {
  return useOutletContext<AdminBusinessDetail>()
}

/** The address of a page of one business: `inBusiness(id, 'staff')`. */
export function inBusiness(businessId: string, ...parts: string[]): string {
  return ['/admin/businesses', businessId, ...parts].join('/')
}
