import { describe, expect, it } from 'vitest'
import {
  listPath,
  type ListParams,
  parseListParams,
  STATUSES,
} from './listParams.ts'

function parse(path: string) {
  return parseListParams(new URL(path, 'http://localhost').searchParams)
}

describe('list parameters', () => {
  it('are in Norwegian in the URL', () => {
    expect(listPath({ status: 'IN_REVIEW', page: 2 })).toBe(
      '/saker?status=under-behandling&side=2',
    )
  })

  it('leave out the defaults', () => {
    expect(listPath({ page: 1 })).toBe('/saker')
  })

  it.each<ListParams>([
    { status: undefined, page: 3 },
    ...STATUSES.map((status) => ({ status, page: 2 })),
  ])('survive a round trip through the URL: %o', (params) => {
    expect(parse(listPath(params))).toEqual(params)
  })

  it.each(['0', '-1', '1.5', 'to', '', '999999999999'])(
    'fall back to page 1 for side=%s',
    (page) => {
      expect(parse(`/saker?side=${page}`).page).toBe(1)
    },
  )

  it('ignore an unknown status', () => {
    expect(parse('/saker?status=RECEIVED').status).toBeUndefined()
  })
})
