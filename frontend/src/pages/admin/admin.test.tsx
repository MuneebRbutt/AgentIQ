// The admin console (ADR-0015): its own login, adding businesses, connecting numbers, staff.
import { screen, waitFor, within } from '@testing-library/react'

import { adminTokenStore } from '../../api/admin-client'
import { tokenStore, type Schemas } from '../../api/client'
import { CONFIG, stopTheClock } from '../../test/clinic'
import { fakeApi, reply } from '../../test/fakeApi'
import { ADMIN, OPERATOR, renderApp } from '../../test/renderApp'

const BEFORE = '2026-12-20T09:00:00Z'
const sara: Schemas['StaffOut'] = { ...OPERATOR, locked_until: null }
const assistant: Schemas['ProfileChannels'] = { id: 'p1', name: 'Spice Garden', domain: 'restaurant', phone_numbers: [], email_addresses: [] }
const business: Schemas['BusinessDetail'] = { id: 'b1', name: 'Spice Garden', created_at: BEFORE, operators: [sara], profiles: [assistant] }
const summary: Schemas['BusinessSummary'] = { id: 'b1', name: 'Spice Garden', created_at: BEFORE, operators: 1, profiles: 1, unreachable_profiles: 1, phone_numbers: 0, email_addresses: 0, open_escalations: 0 }
const counts = { businesses: 2, operators: 3, profiles: 2, phone_numbers: 1, email_addresses: 0, conversations_last_7_days: 9, open_escalations: 1, failed_follow_ups: 0, new_demo_requests: 1 }
const service = (key: string, configured: boolean) => ({ key, name: key, configured, detail: '' })
const twilio = { incoming_webhook_url: 'https://agentiq.example.com/api/v1/voice/incoming', status_callback_url: 'https://agentiq.example.com/api/v1/voice/status', sms_webhook_url: 'https://agentiq.example.com/api/v1/sms/incoming', signatures_checked: true }
const ask: Schemas['DemoRequestOut'] = { id: 'd1', name: 'Dr. Saad Mirza', business_name: 'Smile Dental', business_type: 'clinic', contact: '+92 300 8080808', message: 'Calls after hours', status: 'new', note: null, created_at: BEFORE, handled_at: null }

function adminApi(routes: Parameters<typeof fakeApi>[0] = {}) {
  return fakeApi({
    'GET /api/v1/admin/auth/me': () => ADMIN,
    'GET /api/v1/admin/overview': () => ({ environment: 'development', counts, services: [service('llm', false), service('twilio', true), service('stt', true), service('tts', true), service('email', true), service('sentiment', true)] }),
    'GET /api/v1/admin/businesses': () => [summary, { ...summary, id: 'b2', name: 'CareWell Group', unreachable_profiles: 0, phone_numbers: 1 }],
    'GET /api/v1/admin/businesses/b1': () => business,
    'GET /api/v1/admin/templates/:kind': () => CONFIG,
    ...routes,
  })
}
const open = (path: string) => renderApp(path, { loggedIn: false, admin: true })

beforeEach(() => stopTheClock())

describe('the admin login', () => {
  it('is separate from the owner dashboard', async () => {
    const calls = adminApi({ 'POST /api/v1/admin/auth/login': () => ({ access_token: 'admin-token', token_type: 'bearer', expires_at: '2026-12-31T00:00:00Z', admin: ADMIN }) })
    const { user } = renderApp('/admin', { loggedIn: false })

    await user.type(await screen.findByLabelText('Email'), 'team@agentiq.test')
    await user.type(screen.getByLabelText('Password'), 'correct-horse-1')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Platform overview' })).toBeInTheDocument()
    expect(calls[0].path).toBe('/api/v1/admin/auth/login')
    expect(adminTokenStore.get()).toBe('admin-token')
    expect(tokenStore.get()).toBeNull()
  })

  it('does not accept an owner’s login (NFR03-02)', async () => {
    fakeApi({ 'GET /api/v1/auth/me': () => OPERATOR })
    renderApp('/admin/businesses', { loggedIn: true, admin: false })

    expect(await screen.findByRole('heading', { level: 1, name: 'Admin console.' })).toBeInTheDocument()
  })
})

describe('the overview', () => {
  it('lists what needs doing, and only that', async () => {
    adminApi()
    open('/admin')

    expect(await screen.findByText('1 demo request waits for an answer')).toBeInTheDocument()
    expect(await screen.findByText('Spice Garden still needs a phone number')).toBeInTheDocument()
    expect(screen.getByText('The language model is not set up')).toBeInTheDocument()
    expect(screen.queryByText(/CareWell Group still/)).not.toBeInTheDocument()
    expect(screen.queryByText('Calls and texts are not set up')).not.toBeInTheDocument()
  })

  it('starts an empty platform with adding a business', async () => {
    adminApi({ 'GET /api/v1/admin/businesses': () => [] })
    open('/admin')

    expect(await screen.findByText('Add your first business')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Add business' })).toHaveAttribute('href', '/admin/businesses/new')
  })
})

describe('businesses', () => {
  it('shows who still needs setup', async () => {
    adminApi()
    const { user } = open('/admin/businesses')

    expect(await screen.findByText('CareWell Group')).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Needs setup' }))
    expect(screen.queryByText('CareWell Group')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Manage Spice Garden' })).toHaveAttribute('href', '/admin/businesses/b1')
  })

  it('adds one with its owner, and shows the login once (FR-08-04, TC-08 step 1)', async () => {
    let taken = true
    const calls = adminApi({
      'POST /api/v1/admin/businesses': () => (taken ? reply(409, { title: 'Conflict', status: 409, detail: 'An account with this email exists.' }) : reply(201, { ...business, id: 'b9', name: 'Smile Dental' })),
    })
    const { user } = open('/admin/businesses/new')

    await user.click(await screen.findByRole('button', { name: 'Continue' }))
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getByLabelText('Owner’s email')).toHaveAccessibleDescription(/Enter their email/)

    await user.type(screen.getByLabelText('Business name'), 'Smile Dental')
    await user.type(screen.getByLabelText('Owner’s name'), 'Saad Mirza')
    await user.type(screen.getByLabelText('Owner’s email'), 'saad@smile.test')
    await user.type(screen.getByLabelText('First password'), 'river-stone-42')
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    await user.click(await screen.findByRole('button', { name: 'Create business' }))

    // The refusal is shown where it can be put right.
    expect(await screen.findByLabelText('Owner’s email')).toHaveAccessibleDescription(/already has an account/)
    taken = false
    await user.clear(screen.getByLabelText('Owner’s email'))
    await user.type(screen.getByLabelText('Owner’s email'), 'owner@smile.test')
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    await user.click(await screen.findByRole('button', { name: 'Create business' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Smile Dental is ready' })).toBeInTheDocument()
    expect(screen.getByText('river-stone-42')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Assign a phone number' })).toHaveAttribute('href', '/admin/businesses/b9/channels/p1')
    const body = calls.filter((call) => call.method === 'POST')[1].body as Schemas['NewBusiness']
    expect(body.owner).toEqual({ full_name: 'Saad Mirza', email: 'owner@smile.test', password: 'river-stone-42' })
    expect(body.profile.name).toBe('Smile Dental')
    expect(JSON.stringify(body.profile)).not.toContain('CareWell')
  })
})

describe('connecting a number (FR-02-01)', () => {
  it('checks the number, assigns it and asks before removing it', async () => {
    let numbers: Schemas['PhoneNumberOut'][] = []
    const calls = adminApi({
      'GET /api/v1/admin/profiles/p1/phone-numbers': () => ({ ...twilio, numbers }),
      'GET /api/v1/admin/profiles/p1/email-addresses': () => ({ addresses: [], inbound_enabled: true, mailbox_address: null }),
      'POST /api/v1/admin/profiles/p1/phone-numbers': ({ body }) => {
        numbers = [{ id: 'n1', number: (body as { number: string }).number, created_at: BEFORE }]
        return reply(201, numbers[0])
      },
      'DELETE /api/v1/admin/profiles/p1/phone-numbers/n1': () => {
        numbers = []
        return reply(204)
      },
    })
    const { user } = open('/admin/businesses/b1/channels/p1')

    expect(await screen.findByText('Calls cannot reach this business yet.')).toBeInTheDocument()
    expect(screen.getByText(twilio.incoming_webhook_url)).toBeInTheDocument()
    await user.type(screen.getByLabelText('Number to assign'), '0423')
    await user.click(screen.getByRole('button', { name: 'Assign number' }))
    expect(screen.getByLabelText('Number to assign')).toHaveAccessibleDescription(/Start with \+ and the country code/)
    expect(calls.some((call) => call.method === 'POST')).toBe(false)

    await user.clear(screen.getByLabelText('Number to assign'))
    await user.type(screen.getByLabelText('Number to assign'), '+924235551100')
    await user.click(screen.getByRole('button', { name: 'Assign number' }))
    expect(await screen.findByText('Calls and texts to this number now reach Spice Garden.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^Remove/ }))
    await user.click(await screen.findByRole('button', { name: 'Remove number' }))
    expect(await screen.findByText('Calls cannot reach this business yet.')).toBeInTheDocument()
  })
})

describe('staff (FR-01)', () => {
  it('lets a locked person in again and helps someone who forgot the password', async () => {
    let person = { ...sara, locked_until: '2026-12-24T07:10:00Z' as string | null }
    const calls = adminApi({
      'GET /api/v1/admin/businesses/b1': () => ({ ...business, operators: [person] }),
      'PATCH /api/v1/admin/operators/op-1': () => (person = { ...person, locked_until: null }),
    })
    const { user } = open('/admin/businesses/b1/staff')

    const chosen = await screen.findByRole('region', { name: 'Chosen person' })
    expect(within(chosen).getByText(/Too many wrong passwords/)).toBeInTheDocument()
    await user.click(within(chosen).getByRole('button', { name: 'Unlock now' }))
    expect(await within(chosen).findByText('Can open the Spice Garden dashboard.')).toBeInTheDocument()

    await user.click(within(chosen).getByRole('button', { name: 'Forgot the password?' }))
    await user.type(within(chosen).getByLabelText('New password'), 'short')
    await user.click(within(chosen).getByRole('button', { name: 'Set password' }))
    expect(within(chosen).getByLabelText('New password')).toHaveAccessibleDescription(/Use at least 8 characters/)
    await user.type(within(chosen).getByLabelText('New password'), '-but-longer')
    await user.click(within(chosen).getByRole('button', { name: 'Set password' }))

    expect(await screen.findByText('Sara Khan can log in with the new password')).toBeInTheDocument()
    expect(calls.filter((call) => call.method === 'PATCH').map((call) => call.body)).toEqual([{ unlock: true }, { password: 'short-but-longer', unlock: false }])
  })
})

describe('demo requests', () => {
  it('are answered, and become a business without typing it all again', async () => {
    let request = ask
    const calls = adminApi({
      'GET /api/v1/admin/demo-requests': () => [request],
      'PATCH /api/v1/admin/demo-requests/d1': ({ body }) => (request = { ...request, ...(body as object) }),
    })
    const { user } = open('/admin/demo-requests')

    const chosen = await screen.findByRole('region', { name: 'Chosen request' })
    expect(within(chosen).getByRole('link', { name: 'Call Dr. Saad Mirza' })).toHaveAttribute('href', 'tel:+923008080808')
    await user.click(within(chosen).getByRole('button', { name: 'Mark as handled' }))
    await waitFor(() => expect(calls.find((call) => call.method === 'PATCH')?.body).toMatchObject({ status: 'handled' }))

    await user.click(within(chosen).getByRole('link', { name: 'Create their business' }))
    await user.click(await screen.findByRole('button', { name: 'Continue' }))
    expect(screen.getByLabelText('Business name')).toHaveValue('Smile Dental')
    expect(screen.getByLabelText('Owner’s name')).toHaveValue('Dr. Saad Mirza')
  })
})
