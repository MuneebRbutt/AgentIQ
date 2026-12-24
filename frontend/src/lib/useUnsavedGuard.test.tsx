import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BrowserRouter, Link, Route, Routes } from 'react-router'
import { afterEach, expect, it } from 'vitest'

import { useUnsavedGuard, watchHistory } from './useUnsavedGuard'

function Form() {
  const guard = useUnsavedGuard(true)
  return (
    <>
      <p>The form</p>
      {guard.leaving && (
        <>
          <button onClick={guard.stay}>Stay</button>
          <button onClick={guard.leave}>Leave</button>
        </>
      )}
    </>
  )
}

afterEach(() => window.history.replaceState(null, '', '/'))

// The page tests use a router without browser history, so Back is tested here.
it("asks before the browser's Back button throws changes away", async () => {
  const user = userEvent.setup()
  window.history.replaceState(null, '', '/list')
  watchHistory()
  render(
    <BrowserRouter>
      <Routes>
        <Route path="/list" element={<Link to="/form">Open the form</Link>} />
        <Route path="/form" element={<Form />} />
      </Routes>
    </BrowserRouter>,
  )
  await user.click(screen.getByRole('link', { name: 'Open the form' }))

  window.history.back()
  await user.click(await screen.findByRole('button', { name: 'Stay' }))
  expect(screen.getByText('The form')).toBeInTheDocument()
  expect(window.location.pathname).toBe('/form')

  window.history.back()
  await user.click(await screen.findByRole('button', { name: 'Leave' }))
  expect(await screen.findByRole('link', { name: 'Open the form' })).toBeInTheDocument()
  expect(window.location.pathname).toBe('/list')
})
