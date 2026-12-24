import { setupServer } from 'msw/node'

// Simulates case-api. Each test adds the handlers it needs with server.use().
export const server = setupServer()
