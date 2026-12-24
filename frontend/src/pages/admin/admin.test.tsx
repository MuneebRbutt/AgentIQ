// The admin console (ADR-0015): its own login, onboarding businesses, assigning channels.
import { screen, within } from '@testing-library/react'

import { adminTokenStore } from '../../api/admin-client'
import { tokenStore } from '../../api/client'
import { fakeApi, reply } from '../../test/fakeApi'
import { ADMIN, OPERATOR, renderApp } from '../../test/renderApp'

const SETUP = {
  incoming_webhook_url: 'https://agentiq.example.com/api/v1/voice/incoming',
  status_callback_url: 'https://agentiq.example.com/api/v1/voice/status',
  sms_webhook_url: 'https://agentiq.example.com/api/v1/sms/incoming',
  signatures_checked: true,
}
const BUSINESS = {
  id: 'b1',
  name: 'Spice Garden',
  created_at: '2026-10-01T09:00:00Z',
  operators: [OPERATOR],
  profiles: [{ id: 'p1', name: 'Spice Garden', domain: 'restaurant', phone_numbers: [], email_addresses: [] }],
}

describe('the admin console', () => {
  it('has its own login, separate from the operator dashboard', async () => {
    const calls = fakeApi({
      'POST /api/v1/admin/auth/login': () => ({ access_token: 'admin-token', token_type: 'bearer', expires_at: '2026-12-31T00:00:00Z', admin: ADMIN }),
      'GET /api/v1/admin/overview': () => ({
        environment: 'development',
        counts: { businesses: 2, operators: 3, profiles: 4, phone_numbers: 1, email_addresses: 0, conversations_last_7_days: 9, open_escalations: 1, failed_follow_ups: 0, new_demo_requests: 0 },
        services: [{ key: 'llm', name: 'Language model', configured: false, detail: 'gpt-4o-mini at api.openai.com' }],
      }),
    })
    const { user } = renderApp('/admin', { loggedIn: false })

    await user.type(await screen.findByLabelText('Email'), 'team@agentiq.test')
    await user.type(screen.getByLabelText('Password'), 'correct-horse-1')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('heading', { name: 'Platform overview' })).toBeInTheDocument()
    expect((await screen.findByText('Language model')).closest('li')).toHaveTextContent('gpt-4o-mini')
    expect(calls[0].path).toBe('/api/v1/admin/auth/login')
    expect(adminTokenStore.get()).toBe('admin-token')
    expect(tokenStore.get()).toBeNull() // the operator dashboard stays logged out
  })

  it('does not let an operator login into the admin console', async () => {
    fakeApi({ 'GET /api/v1/auth/me': () => OPERATOR })
    renderApp('/admin/businesses', { loggedIn: true, admin: false })

    expect(await screen.findByRole('heading', { name: 'AgentIQ team login' })).toBeInTheDocument()
  })

  it('assigns a phone number to a business profile and shows the Twilio settings', async () => {
    const numbers: { id: string; number: string; created_at: string }[] = []
    const calls = fakeApi({
      'GET /api/v1/admin/auth/me': () => ADMIN,
      'GET /api/v1/admin/businesses/b1': () => BUSINESS,
      'GET /api/v1/admin/profiles/p1/phone-numbers': () => ({ ...SETUP, numbers }),
      'GET /api/v1/admin/profiles/p1/email-addresses': () => ({ addresses: [], inbound_enabled: false, mailbox_address: null }),
      'POST /api/v1/admin/profiles/p1/phone-numbers': () => {
        const added = { id: 'n1', number: '+14155550123', created_at: '2026-10-21T09:00:00Z' }
        numbers.push(added)
        return reply(201, added)
      },
    })
    const { user } = renderApp('/admin/businesses/b1', { loggedIn: false, admin: true })

    expect(await screen.findByRole('heading', { level: 1, name: 'Spice Garden' })).toBeInTheDocument()
    const accounts = screen.getByRole('table', { name: 'Operator accounts' })
    expect(within(accounts).getByText(OPERATOR.email)).toBeInTheDocument()
    expect(await screen.findByText(SETUP.incoming_webhook_url)).toBeInTheDocument()

    await user.type(screen.getByLabelText('Twilio number'), '+1 415 555 0123')
    await user.click(screen.getByRole('button', { name: 'Add number' }))

    expect(await screen.findByText('+14155550123')).toBeInTheDocument()
    const post = calls.find((call) => call.method === 'POST')
    expect(post?.path).toBe('/api/v1/admin/profiles/p1/phone-numbers')
    expect(post?.headers.get('Authorization')).toBe('Bearer admin-token')
  })

  it('onboards a business with its owner', async () => {
    const created = { ...BUSINESS, id: 'b2', name: 'Grand Hotel', profiles: [] }
    const calls = fakeApi({
      'GET /api/v1/admin/auth/me': () => ADMIN,
      'GET /api/v1/admin/businesses': () => [],
      'POST /api/v1/admin/businesses': () => reply(201, created),
      'GET /api/v1/admin/businesses/b2': () => created,
    })
    const { user } = renderApp('/admin/businesses', { loggedIn: false, admin: true })

    await user.click((await screen.findAllByRole('button', { name: 'Onboard a business' }))[0])
    const dialog = screen.getByRole('dialog', { name: 'Onboard a business' })
    await user.type(within(dialog).getByLabelText('Business name'), 'Grand Hotel')
    await user.type(within(dialog).getByLabelText("Owner's name"), 'Sara Khan')
    await user.type(within(dialog).getByLabelText("Owner's email"), 'sara@grand.test')
    await user.type(within(dialog).getByLabelText('Temporary password'), 'temp-pass-123')
    await user.click(screen.getByRole('button', { name: 'Create business' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Grand Hotel' })).toBeInTheDocument()
    expect(calls.find((call) => call.method === 'POST')?.body).toEqual({
      name: 'Grand Hotel',
      owner: { full_name: 'Sara Khan', email: 'sara@grand.test', password: 'temp-pass-123' },
    })
  })
})
