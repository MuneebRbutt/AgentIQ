import { screen } from '@testing-library/react'

import { fakeApi } from '../../test/fakeApi'
import restaurant from '../../test/fixtures/restaurant.json'
import { OPERATOR, renderApp } from '../../test/renderApp'

const PROFILE = { id: 'p1', name: 'Spice Garden', domain: 'restaurant', version: 3, created_at: '2026-10-01T09:00:00Z', updated_at: '2026-10-19T09:00:00Z', config: restaurant }

function routes() {
  fakeApi({
    'GET /api/v1/auth/me': () => OPERATOR,
    'GET /api/v1/health': () => ({ status: 'ok', version: '0.1.0', checks: {} }),
    'GET /api/v1/profiles': () => [PROFILE],
    'GET /api/v1/profiles/p1': () => PROFILE,
    'GET /api/v1/profiles/p1/sessions': () => [],
    'GET /api/v1/profiles/p1/escalations': () => [],
  })
}

describe('getting around from the keyboard', () => {
  it('opens the command palette with Ctrl+K and jumps to the chosen page', async () => {
    routes()
    const { user } = renderApp('/app/profiles/p1/escalations')
    await screen.findByRole('heading', { name: 'Escalations' })

    await user.keyboard('{Control>}k{/Control}')
    await user.type(screen.getByRole('combobox'), 'conversations')
    await user.keyboard('{Enter}')

    expect(await screen.findByRole('heading', { name: 'Conversations' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Command palette' })).not.toBeInTheDocument()
  })

  it('jumps with "g" then a page key, and lists the shortcuts on "?"', async () => {
    routes()
    const { user } = renderApp('/app/profiles/p1/escalations')
    await screen.findByRole('heading', { name: 'Escalations' })

    await user.keyboard('gc')
    expect(await screen.findByRole('heading', { name: 'Conversations' })).toBeInTheDocument()

    await user.keyboard('?')
    expect(await screen.findByRole('dialog', { name: 'Keyboard shortcuts' })).toBeInTheDocument()
  })
})
