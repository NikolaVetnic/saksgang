import { describe, expect, it } from 'vitest'
import { formatDate, formatNumber } from './format.ts'

describe('formatNumber', () => {
  it('separates thousands with a non-breaking space', () => {
    expect(formatNumber(1_250_000)).toBe('1\u00a0250\u00a0000')
  })
})

describe('formatDate', () => {
  it('uses the Norwegian date when UTC is still on the day before', () => {
    expect(formatDate('2026-10-19T22:30:00Z')).toBe('20.10.2026')
  })
})
