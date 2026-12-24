// The daily work of one business: conversations, bookings, messages. Each hook is one
// request; pages that share data share the key.
import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { api, unwrap, type Schemas } from './client'

export type Session = Schemas['SessionOut']
export type SessionDetail = Schemas['SessionDetail']
export type Turn = Schemas['TurnOut']
export type LiveCall = Schemas['LiveCallOut']
export type Booking = Schemas['BookingOut']
export type BookingEvent = Schemas['BookingEventOut']
export type DayOption = Schemas['DayOptionOut']
export type FollowUp = Schemas['FollowUpOut']
export type FoundItems = Schemas['SearchOut']

const LIVE_MS = 4_000

/** Calls going on right now, asked for every few seconds. */
export function useLiveCallsQuery(profileId: string) {
  return useQuery({
    queryKey: ['live', profileId],
    queryFn: () => unwrap(api.GET('/api/v1/profiles/{profile_id}/calls/live', { params: { path: { profile_id: profileId } } })),
    refetchInterval: LIVE_MS,
  })
}

type SessionFilter = { status?: Session['status']; show?: 'waiting' | 'booked'; limit?: number; offset?: number }

export function useSessionsQuery(profileId: string, query: SessionFilter) {
  return useQuery({
    queryKey: ['sessions', profileId, query],
    queryFn: () => unwrap(api.GET('/api/v1/profiles/{profile_id}/sessions', { params: { path: { profile_id: profileId }, query } })),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  })
}

/** One conversation. While it is going on it is asked for every few seconds. */
export function useSessionQuery(profileId: string, sessionId: string | null) {
  return useQuery({
    queryKey: ['session', profileId, sessionId],
    queryFn: () =>
      unwrap(
        api.GET('/api/v1/profiles/{profile_id}/sessions/{session_id}', { params: { path: { profile_id: profileId, session_id: sessionId ?? '' } } }),
      ),
    enabled: sessionId !== null,
    refetchInterval: (query) => (query.state.data?.status === 'open' ? LIVE_MS : false),
  })
}

type BookingFilter = { starts_from?: string; starts_before?: string; status?: 'confirmed' | 'cancelled' }

export function useBookingsQuery(profileId: string, query: BookingFilter) {
  return useQuery({
    queryKey: ['bookings', profileId, query],
    queryFn: () => unwrap(api.GET('/api/v1/profiles/{profile_id}/bookings', { params: { path: { profile_id: profileId }, query } })),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  })
}

export function useBookingQuery(profileId: string, bookingId: string) {
  return useQuery({
    queryKey: ['bookings', profileId, 'one', bookingId],
    queryFn: () =>
      unwrap(api.GET('/api/v1/profiles/{profile_id}/bookings/{booking_id}', { params: { path: { profile_id: profileId, booking_id: bookingId } } })),
  })
}

export function useBookingEventsQuery(profileId: string, bookingId: string) {
  return useQuery({
    queryKey: ['bookings', profileId, 'events', bookingId],
    queryFn: () =>
      unwrap(
        api.GET('/api/v1/profiles/{profile_id}/bookings/{booking_id}/events', { params: { path: { profile_id: profileId, booking_id: bookingId } } }),
      ),
  })
}

export type DayQuestion = { service_id: string; day: string; step_minutes?: number; party_size?: number; nights?: number; resource_id?: string; booking_id?: string }

/** Every start time of a day, free or not, for the calendar. Null until there is a question. */
export function useDayQuery(profileId: string, query: DayQuestion | null) {
  return useQuery({
    queryKey: ['day', profileId, query],
    queryFn: () =>
      unwrap(
        api.GET('/api/v1/profiles/{profile_id}/availability/day', {
          params: { path: { profile_id: profileId }, query: query ?? { service_id: '', day: '' } },
        }),
      ),
    enabled: query !== null,
  })
}

type FollowUpFilter = { status?: FollowUp['status']; booking_id?: string; session_id?: string; limit?: number; offset?: number }

export function useFollowUpsQuery(profileId: string, query: FollowUpFilter) {
  return useQuery({
    queryKey: ['follow-ups', profileId, query],
    queryFn: () => unwrap(api.GET('/api/v1/profiles/{profile_id}/follow-ups', { params: { path: { profile_id: profileId }, query } })),
    placeholderData: keepPreviousData,
  })
}

export function useFoundQuery(profileId: string, q: string) {
  return useQuery({
    queryKey: ['search', profileId, q],
    queryFn: () => unwrap(api.GET('/api/v1/profiles/{profile_id}/search', { params: { path: { profile_id: profileId }, query: { q } } })),
    enabled: q.length >= 2,
    placeholderData: keepPreviousData,
  })
}
