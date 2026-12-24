// What a business owner sees of their channels: read-only (FR-02, ADR-0015).
import { screen } from '@testing-library/react'

import { fakeApi } from '../../test/fakeApi'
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

describe('channels for the business owner', () => {
  it('shows the assigned number and address, with nothing to configure', async () => {
    const calls = fakeApi({
      'GET /api/v1/auth/me': () => OPERATOR,
      'GET /api/v1/profiles/p1': () => PROFILE,
      'GET /api/v1/profiles/p1/channels': () => ({
        phone_numbers: [{ id: 'n1', number: '+14155550123', created_at: '2026-10-21T09:00:00Z' }],
        email_addresses: [{ id: 'a1', address: 'agentiq.demo+restaurant@gmail.com', created_at: '2026-10-21T09:00:00Z' }],
        calls_enabled: true,
        email_enabled: false,
      }),
    })
    renderApp('/app/profiles/p1/channels')

    expect(await screen.findByText('+14155550123')).toBeInTheDocument()
    expect(screen.getByText('agentiq.demo+restaurant@gmail.com')).toBeInTheDocument()
    expect(screen.getByText('Answering now')).toBeInTheDocument()
    expect(screen.getByText('Being set up by the AgentIQ team')).toBeInTheDocument()
    // No Twilio settings, webhooks or add/remove controls for owners.
    expect(screen.queryByText(/webhook|Twilio/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Add|Remove/ })).not.toBeInTheDocument()
    expect(calls.every((call) => !call.path.includes('/admin/'))).toBe(true)
  })

  it('explains who assigns a number when there is none yet', async () => {
    fakeApi({
      'GET /api/v1/auth/me': () => OPERATOR,
      'GET /api/v1/profiles/p1': () => PROFILE,
      'GET /api/v1/profiles/p1/channels': () => ({ phone_numbers: [], email_addresses: [], calls_enabled: true, email_enabled: true }),
    })
    renderApp('/app/profiles/p1/channels')

    expect(await screen.findByText(/No number yet. The AgentIQ team assigns one/)).toBeInTheDocument()
  })
})
