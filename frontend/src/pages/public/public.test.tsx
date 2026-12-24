import { screen } from '@testing-library/react'

import { tokenStore } from '../../api/client'
import { clinicApi, HOME } from '../../test/clinic'
import { fakeApi, reply } from '../../test/fakeApi'
import { OPERATOR, renderApp } from '../../test/renderApp'

const LOGIN = 'POST /api/v1/auth/login'
const problem = (status: number, detail: string) => reply(status, { title: 'Problem', status, detail })

describe('the landing page', () => {
  it('says what AgentIQ does and leads to a demo and the login', async () => {
    fakeApi({})
    renderApp('/', { loggedIn: false })

    expect(await screen.findByRole('heading', { level: 1, name: /Every call answered/ })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Request a demo' })[0]).toHaveAttribute('href', '/demo')
    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login')
  })

  it('shows another business when its example is chosen', async () => {
    fakeApi({})
    const { user } = renderApp('/', { loggedIn: false })

    await user.click(await screen.findByRole('button', { name: 'Hotel' }))

    expect(screen.getByRole('button', { name: 'Hotel' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Clinic' })).toHaveAttribute('aria-pressed', 'false')
  })
})

describe('logging in (FR-01, TC-01 on the dashboard)', () => {
  it('asks a visitor to log in before any dashboard page', async () => {
    fakeApi({})
    renderApp(`${HOME}/bookings`, { loggedIn: false })

    expect(await screen.findByRole('button', { name: 'Log in' })).toBeInTheDocument()
  })

  it('shows what is missing before asking the API', async () => {
    const calls = fakeApi({})
    const { user } = renderApp('/login', { loggedIn: false })

    await user.type(await screen.findByLabelText('Email'), 'sara')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Enter an email address like name@business.com.')
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Enter your password.')
    expect(calls).toHaveLength(0)
  })

  it('shows the refusal in the API’s own words and logs nobody in (FR-01-03)', async () => {
    fakeApi({ [LOGIN]: () => problem(401, 'Invalid email or password.') })
    const { user } = renderApp('/login', { loggedIn: false })

    await user.type(await screen.findByLabelText('Email'), 'sara@grand.test')
    await user.type(screen.getByLabelText('Password'), 'wrong-password')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.')
    expect(tokenStore.get()).toBeNull()
  })

  it('goes on to the page that was asked for, with the token on every call', async () => {
    const calls = clinicApi({ [LOGIN]: () => ({ access_token: 'tok-1', expires_at: '2026-12-25T10:00:00Z', operator: OPERATOR }) })
    const { user } = renderApp(`${HOME}/follow-ups`, { loggedIn: false })

    await user.type(await screen.findByLabelText('Email'), 'sara@grand.test')
    await user.type(screen.getByLabelText('Password'), 'correct-password')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Follow-ups' })).toBeInTheDocument()
    expect(document.title).toBe('Follow-ups · AgentIQ')
    expect(calls.find((call) => call.path === '/api/v1/profiles/p1')?.headers.get('authorization')).toBe('Bearer tok-1')
  })

  it('opens their own business for the next owner on the same computer (NFR03-02)', async () => {
    clinicApi({
      'POST /api/v1/auth/logout': () => reply(204),
      [LOGIN]: () => ({ access_token: 'tok-2', expires_at: '2026-12-25T10:00:00Z', operator: OPERATOR }),
    })
    // The one before had another business open, and logged out there.
    const { user } = renderApp('/app/profiles/p2/bookings')
    await user.click(await screen.findByRole('button', { name: 'Sign out' }))

    await user.type(await screen.findByLabelText('Email'), 'sara@grand.test')
    await user.type(screen.getByLabelText('Password'), 'correct-password')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByText('CareWell Family Clinic')).toBeInTheDocument()
    expect(screen.queryByText('This business was not found')).not.toBeInTheDocument()
  })

  it('returns to the login with a notice when the session ends (FR-01-04)', async () => {
    clinicApi({ 'GET /api/v1/profiles/:profile/follow-ups': () => problem(401, 'Session expired') })
    renderApp(`${HOME}/follow-ups`)

    expect(await screen.findByText('You were logged out. Please log in again.')).toBeInTheDocument()
    expect(tokenStore.get()).toBeNull()
  })

  it('logs out from the menu', async () => {
    const calls = clinicApi({ 'POST /api/v1/auth/logout': () => reply(204) })
    const { user } = renderApp(HOME)

    await user.click(await screen.findByRole('button', { name: 'Sign out' }))

    expect(await screen.findByRole('button', { name: 'Log in' })).toBeInTheDocument()
    expect(calls.some((call) => call.path === '/api/v1/auth/logout')).toBe(true)
    expect(tokenStore.get()).toBeNull()
  })
})

describe('asking for a demo', () => {
  it('needs a name, a business and a way to reach them, then thanks the visitor', async () => {
    const calls = fakeApi({ 'POST /api/v1/demo-requests': () => reply(204) })
    const { user } = renderApp('/demo', { loggedIn: false })

    await user.click(await screen.findByRole('button', { name: 'Request a demo' }))
    expect(screen.getByLabelText('Your name')).toHaveAccessibleDescription('Please fill this in.')
    expect(calls).toHaveLength(0)

    await user.click(screen.getByRole('button', { name: 'Hotel' }))
    await user.type(screen.getByLabelText('Your name'), 'Asma Farooq')
    await user.type(screen.getByLabelText('Business name'), 'Lakeview Hotel')
    await user.type(screen.getByLabelText('Email or phone'), 'asma@lakeview.test')
    expect(screen.getByText(/Hello, Lakeview Hotel/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Request a demo' }))

    expect(await screen.findByText('Thank you. Our team will contact you.')).toBeInTheDocument()
    expect(calls[0].body).toMatchObject({ name: 'Asma Farooq', business_name: 'Lakeview Hotel', business_type: 'hotel', contact: 'asma@lakeview.test', message: null })
  })
})

describe('addresses that lead nowhere', () => {
  it('shows a way home outside the dashboard', async () => {
    fakeApi({})
    renderApp('/nothing-here', { loggedIn: false })

    expect(await screen.findByRole('heading', { level: 1, name: 'This page does not exist.' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to Home' })).toHaveAttribute('href', '/')
  })

  it('keeps the menu inside the dashboard', async () => {
    clinicApi()
    renderApp(`${HOME}/nothing-here`)

    expect(await screen.findByText('This page does not exist.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Bookings' })).toBeInTheDocument()
  })

  it('answers another business’s address like a missing one (NFR03-02)', async () => {
    clinicApi()
    renderApp('/app/profiles/p2')

    expect(await screen.findByText('This business was not found')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open your business' })).toHaveAttribute('href', '/app')
    expect(screen.queryByRole('link', { name: 'Bookings' })).not.toBeInTheDocument()
  })

  it.each([
    ['/profiles/p1/bookings', 'Bookings'],
    [`${HOME}/settings`, 'Business details'],
    [`${HOME}/escalations`, 'Conversations'],
  ])('sends the old address %s to its new page', async (path, title) => {
    clinicApi()
    renderApp(path)

    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument()
  })
})
