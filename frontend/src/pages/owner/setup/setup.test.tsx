import { screen, waitFor, within } from '@testing-library/react'

import { aConversation, aSession, CLINIC, clinicApi, CONFIG, HOME, stopTheClock } from '../../../test/clinic'
import { reply, type Call } from '../../../test/fakeApi'
import { renderApp } from '../../../test/renderApp'

const P = '/api/v1/profiles/:profile'
const saved = (body: unknown) => {
  const { config } = body as { config: typeof CONFIG }
  return { ...CLINIC, name: config.name, version: CLINIC.version + 1, config }
}

const lastSave = (calls: Call[]) => calls.filter((call) => call.method === 'PUT').at(-1)!.body as { version: number; config: typeof CONFIG }

beforeEach(() => stopTheClock())

describe('a new business (FR-08-04, TC-08 step 1)', () => {
  it('starts from the example of its kind, without the example’s own details', async () => {
    const calls = clinicApi({
      'GET /api/v1/profiles/templates/:kind': () => CONFIG,
      'POST /api/v1/profiles': ({ body }) => reply(201, { ...CLINIC, id: 'p1', name: (body as typeof CONFIG).name, config: body }),
    })
    const { user } = renderApp('/app/profiles/new')

    expect(await screen.findByText(/3 services:/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Create business' }))
    expect(screen.getByLabelText('Business name')).toHaveAccessibleDescription('Enter the name of your business.')

    await user.type(screen.getByLabelText('Business name'), 'Smile Dental')
    await user.click(screen.getByRole('button', { name: 'Create business' }))

    expect(await screen.findByText('Smile Dental is ready to set up')).toBeInTheDocument()
    const body = calls.find((call) => call.method === 'POST' && call.path === '/api/v1/profiles')?.body as typeof CONFIG
    expect(body.name).toBe('Smile Dental')
    expect(body.services).toHaveLength(3)
    // Nobody may be alerted, or answered from, the example clinic's own number and rules.
    expect(body.contact?.phone ?? null).toBeNull()
    expect(body.escalation?.notify_phone ?? null).toBeNull()
    expect(body.policies ?? []).toHaveLength(0)
    expect(JSON.stringify(body)).not.toContain('CareWell')
  })
})

describe('changing the setup (FR-08-05)', () => {
  it('shows what callers will hear, and saves over the version it started from', async () => {
    const calls = clinicApi({ [`PUT ${P}`]: ({ body }) => saved(body) })
    const { user } = renderApp(`${HOME}/setup/services`)

    const price = await screen.findByLabelText('Price (PKR)')
    await user.clear(price)
    await user.type(price, '2400')
    expect(within(screen.getByRole('region', { name: 'What callers get' })).getByText(/It is PKR 2,400 and takes about 15 minutes/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Saved. New calls use this.')).toBeInTheDocument()
    const body = lastSave(calls)
    expect(body.version).toBe(3)
    expect(Number(body.config.services[0].price)).toBe(2400)
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()
  })

  it('shows the server’s refusal under its field and saves nothing (TC-08 step 2, NFR02-02)', async () => {
    const wrong = (...where: string[]) => [{ loc: [...where, 'contact', 'phone'], type: 'string_pattern_mismatch', msg: 'String should match pattern' }]
    clinicApi({
      // The check while typing and the save use the same rules.
      'POST /api/v1/profiles/validate': () => ({ valid: false, errors: wrong() }),
      [`PUT ${P}`]: () => reply(422, { title: 'Unprocessable', status: 422, detail: 'Invalid', errors: wrong('body', 'config') }),
    })
    const { user } = renderApp(`${HOME}/setup/business`)

    const phone = await screen.findByLabelText(/^Phone/)
    await user.clear(phone)
    await user.type(phone, 'call us')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Some fields need another look. They are marked in red.')).toBeInTheDocument()
    expect(phone).toHaveAccessibleDescription('Enter a phone number, like +92 300 1234567.')
    await waitFor(() => expect(phone).toHaveFocus())
    expect(screen.queryByText('Saved. New calls use this.')).not.toBeInTheDocument()
  })

  it('never writes over a colleague’s changes, and can load them', async () => {
    let latest = CLINIC
    clinicApi({ [`GET ${P}`]: () => latest, [`PUT ${P}`]: () => reply(409, { title: 'Conflict', status: 409, detail: 'Changed by someone else.' }) })
    const { user } = renderApp(`${HOME}/setup/business`)

    const name = await screen.findByLabelText('Business name')
    await user.type(name, ' North')
    latest = { ...CLINIC, version: 4, config: { ...CONFIG, name: 'CareWell Family Clinic Lahore' } }
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Someone else changed the settings while you were here')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Load the latest' }))
    await waitFor(() => expect(screen.getByLabelText('Business name')).toHaveValue('CareWell Family Clinic Lahore'))
  })

  it('asks before leaving with changes that are not saved', async () => {
    clinicApi()
    const { user } = renderApp(`${HOME}/setup/business`)
    await user.type(await screen.findByLabelText('Business name'), ' North')

    await user.click(screen.getByRole('link', { name: 'Bookings' }))
    await user.click(await screen.findByRole('button', { name: 'Stay here' }))
    expect(screen.getByLabelText('Business name')).toHaveValue('CareWell Family Clinic North')

    await user.click(screen.getByRole('link', { name: 'Bookings' }))
    await user.click(await screen.findByRole('button', { name: 'Leave without saving' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Bookings' })).toBeInTheDocument()
  })

  it('closes a day and tells callers when the next one is', async () => {
    const calls = clinicApi({ [`PUT ${P}`]: ({ body }) => saved(body) })
    const { user } = renderApp(`${HOME}/setup/hours`)

    await user.click(await screen.findByRole('switch', { name: 'Open on Monday' }))
    expect(screen.getByText(/We open again on Tuesday at 09:00/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await screen.findByText('Saved. New calls use this.')
    expect(lastSave(calls).config.opening_hours.monday).toEqual([])
  })

  it('switches the kind of booking and asks for the times it needs', async () => {
    clinicApi()
    const { user } = renderApp(`${HOME}/setup/rules`)

    await user.click(await screen.findByRole('radio', { name: 'Overnight stays' }))

    expect(screen.getByLabelText('Check-in')).toBeInTheDocument()
    expect(screen.getByLabelText('Check-out')).toBeInTheDocument()
  })
})

const DOCUMENT = { id: 'd1', filename: 'Price list.pdf', content_type: 'application/pdf', size_bytes: 48213, sha256: 'ba3b', chunk_count: 6, uploaded_by: null, created_at: '2026-12-20T09:00:00Z', updated_at: '2026-12-20T09:00:00Z' }

describe('documents and questions (FR-05, TC-05 on the dashboard)', () => {
  it('uploads a file, and refuses a kind it cannot read before sending it', async () => {
    const documents: (typeof DOCUMENT)[] = []
    const calls = clinicApi({
      [`GET ${P}/documents`]: () => documents,
      [`GET ${P}/documents/:document`]: () => ({ ...DOCUMENT, text: 'General consultation: PKR 2,000.' }),
      [`POST ${P}/documents`]: () => {
        documents.push(DOCUMENT)
        return reply(201, { ...DOCUMENT, replaced: false })
      },
    })
    const { user } = renderApp(`${HOME}/setup/documents`)
    await screen.findByText('No documents yet')
    const input = document.querySelector<HTMLInputElement>('input[type="file"]')!
    input.removeAttribute('accept') // as when a file is dropped on the page

    await user.upload(input, new File(['x'], 'menu.jpg', { type: 'image/jpeg' }))
    expect(await screen.findByText('menu.jpg was not added')).toBeInTheDocument()
    expect(calls.some((call) => call.method === 'POST' && call.path.endsWith('/documents'))).toBe(false)

    await user.upload(input, new File(['x'], 'Price list.pdf', { type: 'application/pdf' }))
    expect(await screen.findByText('Price list.pdf is ready. AgentIQ can answer from it now.')).toBeInTheDocument()
    expect(await screen.findByRole('region', { name: 'Price list.pdf' })).toHaveTextContent('General consultation: PKR 2,000.')
  })

  it('shows where an answer came from, and says so when there is none (FR-05-05)', async () => {
    const answer = (question: string) =>
      question.includes('parking')
        ? { agent: 'knowledge', status: 'no_answer', message: 'I do not know.', missing: [], alternatives: [], data: { sources: [] } }
        : { agent: 'knowledge', status: 'completed', message: 'It is PKR 2,000.', missing: [], alternatives: [], data: { sources: [{ document_id: 'd1', filename: 'Price list.pdf', text: 'General consultation: PKR 2,000.' }], used: 0 } }
    clinicApi({
      [`GET ${P}/documents`]: () => [DOCUMENT],
      [`GET ${P}/documents/:document`]: () => ({ ...DOCUMENT, text: 'Our prices. General consultation: PKR 2,000. Follow-up: PKR 1,000.' }),
      [`POST ${P}/knowledge/ask`]: ({ body }) => answer((body as { question: string }).question),
    })
    const { user } = renderApp(`${HOME}/setup/documents`)
    const ask = async (question: string) => {
      await user.clear(await screen.findByLabelText('Type a question'))
      await user.type(screen.getByLabelText('Type a question'), question)
      await user.click(screen.getByRole('button', { name: 'Ask' }))
    }

    await ask('How much is a consultation?')
    expect(await screen.findByText('Found in: Price list.pdf')).toBeInTheDocument()
    expect(document.querySelector('mark')).toHaveTextContent('General consultation: PKR 2,000.')

    await ask('Is there parking?')
    expect(await screen.findByText('Not in your documents, so it says so.')).toBeInTheDocument()
    expect(screen.getByText(/I don’t have that information/)).toBeInTheDocument()
  })
})

describe('the other setup pages', () => {
  it.each([
    ['bookable', 'Who can be booked', 'Dr. Ayesha Malik'],
    ['questions', 'Common questions', 'Do you accept walk-ins?'],
    ['voice', 'Greeting and style', 'Calm and reassuring'],
    ['alerts', 'Team alerts', 'chest pain'],
    ['messages', 'Follow-up messages', 'Feedback request'],
    ['channels', 'Phone and email', '+924235904400'],
  ])('%s opens with what is saved', async (page, title, words) => {
    clinicApi({ [`GET ${P}/documents`]: () => [] })
    renderApp(`${HOME}/setup/${page}`)

    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveTextContent(words)
  })

  it('answers the example messages the way the alert rules say (FR-06-04)', async () => {
    clinicApi()
    renderApp(`${HOME}/setup/alerts`)

    expect(await screen.findByText('Alerts you: it contains “emergency”')).toBeInTheDocument()
  })
})

describe('trying the assistant (FR-08-02)', () => {
  it('starts a real conversation with the first message, and shows how each reply was made', async () => {
    const conversation = aConversation()
    let turns = 0
    const calls = clinicApi({
      [`POST ${P}/sessions`]: () => reply(201, { ...aSession({ id: 's5', channel: 'text', status: 'open', turn_count: 0 }), greeting: 'Hello' }),
      [`POST ${P}/sessions/:session/messages`]: () => {
        turns += 2
        return { reply: 'ok', handed_off: turns === 4, outcome: 'answered', results: [], timings: {}, sentiment: null, escalation: null }
      },
      [`GET ${P}/sessions/:session`]: () => ({ ...conversation, id: 's5', channel: 'text', status: turns === 4 ? 'handed_off' : 'open', turns: conversation.turns.slice(0, turns) }),
    })
    const { user } = renderApp(`${HOME}/setup/try`)

    // Only looking leaves nothing behind in Conversations.
    const box = await screen.findByLabelText('Message')
    expect(calls.some((call) => call.method === 'POST')).toBe(false)

    await user.type(box, 'How much is a consultation?')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(await screen.findByText('A general consultation is PKR 2,000.')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'How you sounded' })).getByText('Calm')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Message'), 'Nobody called me back. This is terrible.')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(await screen.findByText(/This chat went to your team/)).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'How you sounded' })).getByText('Your team was alerted.')).toBeInTheDocument()
    expect(calls.filter((call) => call.method === 'POST').map((call) => call.path.split('/').slice(5).join('/'))).toEqual(['sessions', 'sessions/s5/messages', 'sessions/s5/messages'])
  })
})
