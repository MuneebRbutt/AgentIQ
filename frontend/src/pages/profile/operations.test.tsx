// Follow-ups (FR-07), the knowledge check (FR-05) and the shell's status and guard.
import { screen, within } from '@testing-library/react'

import { fakeApi, reply } from '../../test/fakeApi'
import restaurant from '../../test/fixtures/restaurant.json'
import { OPERATOR, renderApp } from '../../test/renderApp'

const PROFILE = {
  id: 'p1',
  name: 'Spice Garden',
  domain: 'restaurant',
  version: 3,
  created_at: '2026-10-01T09:00:00Z',
  updated_at: '2026-10-19T09:00:00Z',
  config: restaurant,
}

const REMINDER = {
  id: 'f1',
  profile_id: 'p1',
  kind: 'reminder',
  channel: 'sms',
  recipient: '+923001234567',
  subject: '',
  body: 'Reminder: your table at Spice Garden is tomorrow at 7:00 PM.',
  status: 'pending',
  attempts: 0,
  last_error: null,
  due_at: '2030-10-20T14:00:00Z',
  sent_at: null,
  booking_id: 'b1',
  session_id: null,
  escalation_id: null,
  created_at: '2026-10-19T10:00:00Z',
  updated_at: '2026-10-19T10:00:00Z',
}

function routes(extra: Parameters<typeof fakeApi>[0]) {
  return fakeApi({
    'GET /api/v1/auth/me': () => OPERATOR,
    'GET /api/v1/profiles/p1': () => PROFILE,
    ...extra,
  })
}

describe('follow-ups (FR-07)', () => {
  it('shows a scheduled reminder and cancels it only after confirming', async () => {
    let status = 'pending'
    const calls = routes({
      'GET /api/v1/profiles/p1/follow-ups': () => [{ ...REMINDER, status }],
      'POST /api/v1/profiles/p1/follow-ups/f1/cancel': () => {
        status = 'cancelled'
        return { ...REMINDER, status }
      },
    })
    const { user } = renderApp('/app/profiles/p1/follow-ups')

    const table = await screen.findByRole('table', { name: 'Follow-ups' })
    expect(within(table).getByText('Scheduled')).toBeInTheDocument()
    await user.click(within(table).getByRole('button', { name: /Cancel Reminder/ }))

    const dialog = screen.getByRole('dialog', { name: 'Cancel this follow-up?' })
    await user.click(within(dialog).getByRole('button', { name: 'Keep it scheduled' }))
    expect(calls.some((call) => call.path.endsWith('/cancel'))).toBe(false)

    await user.click(within(table).getByRole('button', { name: /Cancel Reminder/ }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel follow-up' }))

    expect(await within(table).findByText('Cancelled')).toBeInTheDocument()
    expect(calls.filter((call) => call.path.endsWith('/cancel'))).toHaveLength(1)
  })
})

describe('knowledge (FR-05)', () => {
  it('asks the Knowledge agent and shows the answer with its sources', async () => {
    const calls = routes({
      'GET /api/v1/profiles/p1/documents': () => [],
      'POST /api/v1/profiles/p1/knowledge/ask': () => ({
        agent: 'knowledge',
        status: 'completed',
        message: 'Yes, we have a vegetarian thali and paneer tikka.',
        data: { sources: [{ filename: 'menu.md', chunk_index: 0, score: 0.82 }] },
        missing: [],
        alternatives: [],
      }),
    })
    const { user } = renderApp('/app/profiles/p1/knowledge')

    expect(await screen.findByText('No documents yet')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Question'), 'Do you have vegetarian food?')
    await user.click(screen.getByRole('button', { name: 'Ask' }))

    expect(await screen.findByText('Yes, we have a vegetarian thali and paneer tikka.')).toBeInTheDocument()
    expect(screen.getByText(/menu\.md #1/)).toBeInTheDocument()
    expect(calls.find((call) => call.path.endsWith('/knowledge/ask'))?.body).toEqual({ question: 'Do you have vegetarian food?' })
  })
})

describe('the dashboard shell', () => {
  it('shows each service in the system status', async () => {
    routes({
      'GET /api/v1/profiles': () => [],
      'GET /api/v1/health': () => reply(503, { status: 'degraded', version: '0.1.0', checks: { database: 'unavailable', redis: 'ok' } }),
    })
    const { user } = renderApp('/app')

    await user.click(await screen.findByRole('button', { name: 'System status: Service degraded' }))
    const services = screen.getByRole('list', { name: 'Service status' })
    expect(within(services).getByText('PostgreSQL').closest('li')).toHaveTextContent('Down')
    expect(within(services).getByText('Redis').closest('li')).toHaveTextContent('Healthy')
  })

  it('asks before leaving the profile editor with unsaved changes', async () => {
    routes({
      'POST /api/v1/profiles/validate': () => ({ valid: true, errors: [] }),
      'GET /api/v1/profiles/p1/sessions': () => [],
    })
    const { user } = renderApp('/app/profiles/p1/settings')

    const name = await screen.findByLabelText('Business name')
    await user.clear(name)
    // Pasted, not typed: every key redraws this very large form.
    await user.paste('Spice Garden Gulberg')
    await user.click(screen.getByRole('link', { name: 'Conversations' }))

    const dialog = screen.getByRole('dialog', { name: 'Leave without saving?' })
    await user.click(within(dialog).getByRole('button', { name: 'Keep editing' }))
    expect(screen.getByLabelText('Business name')).toHaveValue('Spice Garden Gulberg')

    await user.click(screen.getByRole('link', { name: 'Conversations' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Discard changes' }))
    expect(await screen.findByRole('heading', { name: 'Conversations' })).toBeInTheDocument()
  })
})
