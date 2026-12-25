/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Same origin for the browser, so case-api needs no CORS setup
    proxy: {
      '/api': process.env.CASE_API_URL ?? 'http://localhost:8080',
    },
  },
  test: {
    // The tests in e2e/ belong to Playwright
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
