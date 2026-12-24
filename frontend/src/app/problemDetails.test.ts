import { describe, expect, it } from 'vitest'
import { toApiError } from './problemDetails.ts'

describe('toApiError', () => {
  it('reads title, detail and field errors from Problem Details', () => {
    const error = toApiError({
      status: 400,
      data: {
        title: 'Invalid request',
        status: 400,
        detail: 'One or more fields are invalid.',
        errors: { amount: ['must be greater than 0'] },
      },
    })

    expect(error).toEqual({
      status: 400,
      title: 'Invalid request',
      detail: 'One or more fields are invalid.',
      fieldErrors: { amount: ['must be greater than 0'] },
    })
  })

  it.each([
    [409, 'Invalid status transition'],
    [422, 'Organization cannot apply'],
  ])('has no field errors for %i without errors', (status, title) => {
    const error = toApiError({ status, data: { title, detail: 'Details' } })

    expect(error).toEqual({ status, title, detail: 'Details', fieldErrors: {} })
  })

  it('ignores field errors in an unexpected format', () => {
    const error = toApiError({
      status: 400,
      data: {
        errors: { amount: 'not a list', purpose: ['must not be blank'] },
      },
    })

    expect(error.fieldErrors).toEqual({ purpose: ['must not be blank'] })
  })

  it('keeps the status when the response is empty', () => {
    expect(toApiError({ status: 500, data: null })).toEqual({
      status: 500,
      fieldErrors: {},
    })
  })

  it('keeps the status when the response is not JSON', () => {
    const error = toApiError({
      status: 'PARSING_ERROR',
      originalStatus: 502,
      data: '<h1>Bad Gateway</h1>',
      error: 'SyntaxError',
    })

    expect(error).toEqual({ status: 502, fieldErrors: {} })
  })

  it('has no status when the server could not be reached', () => {
    const error = toApiError({ status: 'FETCH_ERROR', error: 'TypeError' })

    expect(error).toEqual({ status: null, fieldErrors: {} })
  })
})
