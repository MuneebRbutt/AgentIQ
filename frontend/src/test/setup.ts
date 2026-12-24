import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// Pages load on demand, which takes more than the default second on a busy machine.
configure({ asyncUtilTimeout: 10_000 })

// jsdom cannot draw; the moving pictures are only for looking at.
HTMLCanvasElement.prototype.getContext = () => null

afterEach(() => {
  cleanup()
  sessionStorage.clear()
  localStorage.clear()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  vi.restoreAllMocks()
})
