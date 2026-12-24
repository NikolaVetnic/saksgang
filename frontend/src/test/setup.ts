import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { server } from './server.ts'

beforeAll(() => {
  // A request without a handler is a mistake in the test, not something to send to the network
  server.listen({ onUnhandledFrame: 'error' })
})

// Vitest globals are off, so Testing Library cannot register this itself
afterEach(() => {
  cleanup()
  server.resetHandlers()
})

afterAll(() => {
  server.close()
})
