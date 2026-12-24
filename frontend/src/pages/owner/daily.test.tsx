import { screen, waitFor, within } from '@testing-library/react'

import { aBooking, aConversation, aFollowUp, aSession, anEscalation, CLINIC, clinicApi, CONFIG, HOME, stopTheClock } from '../../test/clinic'
import { reply } from '../../test/fakeApi'
import { renderApp } from '../../test/renderApp'

const P = '/api/v1/profiles/:profile'
const day = (query: string) => new URLSearchParams(query)

beforeEach(() => stopTheClock())

describe('after logging in (ADR-0019)', () => {
  it('opens the one business of the login, with nothing to choose or add', async () => {
    clinicApi()
    renderApp('/app')

    expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Sara' })).toBeInTheDocument()
    expect(await screen.findByText('Assistant is answering')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /business/i })).not.toBeInTheDocument()
  })

  it('says who to ask when the business is not set up yet', async () => {
    clinicApi({ 'GET /api/v1/profiles': () => [] })
    renderApp('/app')

    expect(await screen.findByText('Your business is not ready yet')).toBeInTheDocument()
  })
})

describe('home (FR-08-03)', () => {
  it('starts with who is waiting, then the figures of the period', async () => {
    const calls = clinicApi({ [`GET ${P}/escalations`]: () => [anEscalation()], [`GET ${P}/bookings`]: () => [aBooking()] })
    const { user } = renderApp(HOME)

    expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Sara' })).toBeInTheDocument()
    expect(await screen.findByText('1 customer is waiting for you.')).toBeInTheDocument()
    expect(screen.getByText(/sounded very upset/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Call back' })).toHaveAttribute('href', `${HOME}/conversations/s1`)
    expect(screen.getByRole('link', { name: /Conversations.*1 waiting for you/ })).toBeInTheDocument()
    expect(await screen.findByText('25 of 28')).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: /17:30 · Ali Khan/ })).toHaveAttribute('href', `${HOME}/bookings/b1`)

    await user.click(screen.getByRole('radio', { name: '30 days' }))
    await waitFor(() => expect(calls.some((call) => call.path.endsWith('/analytics') && call.query === 'days=30')).toBe(true))
  })

  it('shows a call that is going on, and the way to watch it', async () => {
    clinicApi({
      [`GET ${P}/calls/live`]: () => [{ session_id: 's9', customer_phone: '+92 321 5554433', customer_name: null, state: 'listening', started_at: '2026-12-24T06:59:00Z', latest_text: 'Is the doctor in today?', turn_count: 2 }],
    })
    renderApp(HOME)

    expect(await screen.findByText(/Call in progress · \+92 321 5554433/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Watch' })).toHaveAttribute('href', `${HOME}/conversations/s9`)
  })

  it('lists the steps that are left until a customer has called', async () => {
    clinicApi({
      [`GET ${P}/sessions`]: () => [],
      [`GET ${P}/channels`]: () => ({ phone_numbers: [], email_addresses: [], calls_enabled: true, email_enabled: false }),
      'GET /api/v1/profiles/templates/clinic': () => CONFIG,
    })
    const { user } = renderApp(HOME)

    // Services, people and hours are still the example; nobody tried it; there is no number.
    expect(await screen.findByText('5 steps left before customers can call.')).toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: /These are right/ })[0])
    expect(screen.getByText('4 steps left before customers can call.')).toBeInTheDocument()
  })
})

describe('conversations (FR-08-03, TC-08 step 3)', () => {
  it('shows who said what, how they felt and what the agents did', async () => {
    clinicApi({ [`GET ${P}/sessions/:session`]: () => aConversation() })
    const { user } = renderApp(`${HOME}/conversations/s1`)

    expect(await screen.findByText(/Calm at first, then upset\./)).toBeInTheDocument()
    // It opens at the message that called the team in.
    const cards = within(screen.getByRole('group', { name: 'How the customer felt' })).getAllByRole('button')
    expect(cards[1]).toHaveAttribute('aria-pressed', 'true')
    expect(cards[1]).toHaveTextContent('91% sure')

    await user.click(cards[0])
    expect(screen.getByText('A general consultation is PKR 2,000.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'How this reply was made' })).toBeInTheDocument()
    expect(screen.getByText(/Not needed this time: Booking/)).toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: 'Every word' }))
    expect(screen.getAllByText(/^Customer · /)).toHaveLength(2)
  })

  it('takes a waiting customer from the call to a note for the team (FR-06-04)', async () => {
    let escalation = anEscalation()
    const calls = clinicApi({
      [`GET ${P}/sessions/:session`]: () => aConversation({ escalations: [escalation] }),
      [`PATCH ${P}/escalations/:escalation`]: ({ body }) => (escalation = { ...escalation, ...(body as object) }),
    })
    const { user } = renderApp(`${HOME}/conversations/s1`)

    expect(await screen.findByRole('link', { name: 'Call +92 300 1112233' })).toHaveAttribute('href', 'tel:+923001112233')
    await user.click(screen.getByRole('button', { name: 'I am calling now' }))
    await user.type(await screen.findByLabelText('What did you do?'), 'Moved her visit to Friday.')
    await user.click(screen.getByRole('button', { name: 'Mark as done' }))

    expect(await screen.findByText('Finished. Nobody else needs to call.')).toBeInTheDocument()
    expect(screen.getByText('Moved her visit to Friday.')).toBeInTheDocument()
    expect(calls.filter((call) => call.method === 'PATCH').map((call) => call.body)).toEqual([{ status: 'acknowledged' }, { status: 'resolved', note: 'Moved her visit to Friday.' }])
  })

  it('asks the API for the customers who need a person', async () => {
    const calls = clinicApi({ [`GET ${P}/sessions/:session`]: () => aConversation(), [`GET ${P}/sessions`]: ({ query }) => (day(query).get('show') === 'waiting' ? [] : [aSession()]) })
    const { user } = renderApp(`${HOME}/conversations`)

    await user.click(await screen.findByRole('radio', { name: 'Needs you' }))

    expect(await screen.findByText('Nobody is waiting for you')).toBeInTheDocument()
    expect(calls.some((call) => day(call.query).get('show') === 'waiting')).toBe(true)
  })

  it('says so when AgentIQ was not sure how the customer felt (FR-06-03)', async () => {
    clinicApi({ [`GET ${P}/sessions/:session`]: () => aConversation({ needs_review: true, escalations: [], escalation_status: null, status: 'closed' }) })
    renderApp(`${HOME}/conversations/s1`)

    expect(await screen.findByText('AgentIQ was not sure how this customer felt')).toBeInTheDocument()
  })
})

const SLOTS = [
  { starts_at: '2026-12-24T17:00:00+05:00', ends_at: '2026-12-24T17:15:00+05:00', available: false, resource_ids: [], reason: 'full' },
  { starts_at: '2026-12-24T17:15:00+05:00', ends_at: '2026-12-24T17:30:00+05:00', available: true, resource_ids: ['dr-ayesha'], reason: null },
]

describe('bookings (FR-04)', () => {
  it('shows the day and the booking that comes next', async () => {
    clinicApi({ [`GET ${P}/bookings`]: () => [aBooking(), aBooking({ id: 'b2', reference: 'Z4C8R2', status: 'cancelled', customer: { id: 'c2', name: 'Zara Malik', phone: '+92 301 4445566', email: null } })] })
    renderApp(`${HOME}/bookings`)

    const chosen = await screen.findByRole('complementary', { name: 'Chosen booking' })
    expect(await within(chosen).findByText('Ali Khan')).toBeInTheDocument()
    expect(within(chosen).getByRole('link', { name: 'Open booking' })).toHaveAttribute('href', `${HOME}/bookings/b1`)
    expect(screen.getByText('Cancelled on this day')).toBeInTheDocument()
  })

  it('books a free time for a customer at the desk', async () => {
    const calls = clinicApi({
      [`GET ${P}/availability/day`]: () => SLOTS,
      [`POST ${P}/bookings`]: () => reply(201, aBooking({ id: 'b7', reference: 'NEW777', source: 'dashboard' })),
      [`GET ${P}/bookings/:booking`]: () => aBooking({ id: 'b7', reference: 'NEW777', source: 'dashboard' }),
      [`GET ${P}/bookings/:booking/events`]: () => [],
    })
    const { user } = renderApp(`${HOME}/bookings/new`)

    // A taken time is shown, but cannot be chosen.
    expect(await screen.findByRole('button', { name: '17:00' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Book it' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: '17:15' }))
    await user.click(screen.getByRole('button', { name: 'Book it' }))
    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription('Add the customer’s name.')

    await user.type(screen.getByLabelText('Name'), 'Hira Saleem')
    await user.type(screen.getByLabelText('Phone'), '+92 321 5554433')
    await user.type(screen.getByLabelText('Patient\'s age'), '29')
    await user.type(screen.getByLabelText('Reason for visit'), 'Fever')
    await user.click(screen.getByRole('button', { name: 'Book it' }))

    expect(await screen.findByText('Booked. Code NEW777')).toBeInTheDocument()
    expect(calls.find((call) => call.method === 'POST' && call.path.endsWith('/bookings'))?.body).toMatchObject({
      service_id: 'general-consultation',
      resource_id: 'dr-ayesha',
      start: '2026-12-24T17:15',
      customer: { name: 'Hira Saleem', phone: '+92 321 5554433', email: null },
      details: { patient_age: '29', reason_for_visit: 'Fever' },
    })
  })

  it('says so when somebody else just took the time (FR-04-02)', async () => {
    clinicApi({ [`GET ${P}/availability/day`]: () => SLOTS, [`POST ${P}/bookings`]: () => reply(409, { title: 'Conflict', status: 409, detail: 'That time is no longer available.' }) })
    const { user } = renderApp(`${HOME}/bookings/new`)

    await user.click(await screen.findByRole('button', { name: '17:15' }))
    await user.type(screen.getByLabelText('Name'), 'Hira Saleem')
    await user.type(screen.getByLabelText('Phone'), '+92 321 5554433')
    await user.type(screen.getByLabelText('Patient\'s age'), '29')
    await user.type(screen.getByLabelText('Reason for visit'), 'Fever')
    await user.click(screen.getByRole('button', { name: 'Book it' }))

    expect(await screen.findByText('That time was just taken')).toBeInTheDocument()
  })

  it('moves and cancels a booking, asking before it cancels (FR-04-04)', async () => {
    let booking = aBooking()
    const calls = clinicApi({
      [`GET ${P}/availability/day`]: () => SLOTS,
      [`GET ${P}/bookings/:booking`]: () => booking,
      [`GET ${P}/bookings/:booking/events`]: () => [{ kind: 'created', actor: 'customer', changes: {}, created_at: booking.created_at }],
      [`PATCH ${P}/bookings/:booking`]: () => (booking = aBooking({ starts_at: '2026-12-24T12:15:00Z', ends_at: '2026-12-24T12:30:00Z' })),
      [`POST ${P}/bookings/:booking/cancel`]: () => (booking = aBooking({ status: 'cancelled' })),
    })
    const { user } = renderApp(`${HOME}/bookings/b1`)

    expect(await screen.findByText('Booked by AgentIQ')).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Move' }))
    await user.click(await screen.findByRole('button', { name: '17:15' }))
    await user.click(screen.getByRole('button', { name: /^Move to/ }))
    expect(await screen.findByText(/^Moved to/)).toBeInTheDocument()
    expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({ start: '2026-12-24T17:15', resource_id: 'dr-ayesha' })

    await user.click(screen.getByRole('radio', { name: 'Cancel booking' }))
    expect(calls.some((call) => call.path.endsWith('/cancel'))).toBe(false)
    await user.click(screen.getByRole('button', { name: 'Yes, cancel it' }))
    expect(await screen.findByText('Booking K7M2Q9 is cancelled')).toBeInTheDocument()
    expect(await screen.findByText('This time is free again for another caller.')).toBeInTheDocument()
  })

  it('shows nights instead of times when the profile books by the night (FR-08-07)', async () => {
    const config = { ...CONFIG, booking_rules: { ...CONFIG.booking_rules, mode: 'overnight', check_in_time: '14:00', check_out_time: '12:00', max_nights: 30 } }
    clinicApi({ [`GET ${P}`]: () => ({ ...CLINIC, config }) })
    renderApp(`${HOME}/bookings`)

    expect(await screen.findByText('Rooms free each night')).toBeInTheDocument()
  })
})

describe('follow-ups (FR-07)', () => {
  it('stops a reminder only after asking', async () => {
    let item = aFollowUp()
    const calls = clinicApi({
      [`GET ${P}/follow-ups`]: () => [item],
      [`POST ${P}/follow-ups/:item/cancel`]: () => (item = aFollowUp({ status: 'cancelled' })),
    })
    const { user } = renderApp(`${HOME}/follow-ups`)

    expect(await screen.findByText(/It goes out by itself/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Cancel this message' }))
    expect(calls.some((call) => call.method === 'POST')).toBe(false)
    await user.click(screen.getByRole('button', { name: 'Cancel message' }))

    expect(await screen.findByText('This message will not be sent.')).toBeInTheDocument()
  })
})

describe('search', () => {
  it('opens with Ctrl+K and finds people, bookings and settings', async () => {
    clinicApi({ [`GET ${P}/search`]: () => ({ bookings: [aBooking()], customers: [], conversations: [aSession()], documents: [] }) })
    const { user } = renderApp(HOME)
    await screen.findByRole('link', { name: 'Bookings' })

    await user.keyboard('{Control>}k{/Control}')
    await user.type(await screen.findByRole('searchbox', { name: 'What are you looking for?' }), 'ali')

    expect(await screen.findByRole('link', { name: /Ali Khan · Thu/ })).toHaveAttribute('href', `${HOME}/bookings/b1`)
    expect(screen.getByText('2 results')).toBeInTheDocument()

    await user.clear(screen.getByRole('searchbox'))
    await user.type(screen.getByRole('searchbox'), 'price')
    expect(await screen.findByRole('link', { name: /Services and prices/ })).toHaveAttribute('href', `${HOME}/setup/services`)
  })
})
