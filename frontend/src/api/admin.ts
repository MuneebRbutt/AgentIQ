import { useQuery } from '@tanstack/react-query'

import { adminApi } from './admin-client'
import { unwrap, type Schemas } from './client'

export type AdminBusiness = Schemas['BusinessSummary']
export type AdminBusinessDetail = Schemas['BusinessDetail']
export type Assistant = Schemas['ProfileChannels']
export type Staff = Schemas['StaffOut']
export type DemoRequest = Schemas['DemoRequestOut']
export type ServiceStatus = Schemas['ServiceStatus']

// Everything here starts with 'admin', so one change can refresh every figure of the console.

/** The figures of the whole platform; also feeds the count in the admin menu. */
export function useOverviewQuery(enabled = true) {
  return useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: () => unwrap(adminApi.GET('/api/v1/admin/overview')),
    enabled,
    refetchInterval: 60_000,
  })
}

export function useAdminBusinessesQuery() {
  return useQuery({ queryKey: ['admin', 'businesses'], queryFn: () => unwrap(adminApi.GET('/api/v1/admin/businesses')) })
}

export function useAdminBusinessQuery(businessId: string) {
  return useQuery({
    queryKey: ['admin', 'business', businessId],
    queryFn: () => unwrap(adminApi.GET('/api/v1/admin/businesses/{business_id}', { params: { path: { business_id: businessId } } })),
  })
}

/** The example a new assistant starts from. It never changes while the page is open. */
export function useAdminTemplateQuery(domain: Schemas['Domain']) {
  return useQuery({
    queryKey: ['admin', 'template', domain],
    queryFn: () => unwrap(adminApi.GET('/api/v1/admin/templates/{domain}', { params: { path: { domain } } })),
    staleTime: Infinity,
  })
}

export function usePhoneSetupQuery(profileId: string) {
  return useQuery({
    queryKey: ['admin', 'phone-numbers', profileId],
    queryFn: () => unwrap(adminApi.GET('/api/v1/admin/profiles/{profile_id}/phone-numbers', { params: { path: { profile_id: profileId } } })),
  })
}

export function useEmailSetupQuery(profileId: string) {
  return useQuery({
    queryKey: ['admin', 'email-addresses', profileId],
    queryFn: () => unwrap(adminApi.GET('/api/v1/admin/profiles/{profile_id}/email-addresses', { params: { path: { profile_id: profileId } } })),
  })
}

export function useDemoRequestsQuery() {
  return useQuery({
    queryKey: ['admin', 'demo-requests'],
    queryFn: () => unwrap(adminApi.GET('/api/v1/admin/demo-requests', { params: { query: { limit: 200 } } })),
    refetchInterval: 60_000,
  })
}
