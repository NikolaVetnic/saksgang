import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { type AppStore, createStore } from '../../app/store.ts'
import { server } from '../../test/server.ts'
import { statisticsApi } from '../statistics/statisticsApi.ts'
import { grantApplicationsApi } from './grantApplicationsApi.ts'
import type { GrantApplicationDetails } from './types.ts'

const {
  addNote,
  changeStatus,
  createGrantApplication,
  getGrantApplication,
  listGrantApplications,
} = grantApplicationsApi.endpoints
const { getStatistics } = statisticsApi.endpoints

const ID = '0199f3a2-5c1e-7b3d-9a4f-2e8c6d1b0a77'

const received: GrantApplicationDetails = {
  id: ID,
  organizationNumber: '974760673',
  organizationName: 'REGISTERENHETEN I BRØNNØYSUND',
  applicantName: 'Ola Nordmann',
  applicantEmail: 'ola.nordmann@example.com',
  amount: 25_000,
  purpose: 'Nye drakter til barnelaget',
  status: 'RECEIVED',
  allowedNextStatuses: ['IN_REVIEW'],
  createdAt: '2026-10-19T08:30:00Z',
  updatedAt: '2026-10-19T08:30:00Z',
  version: 0,
  statusHistory: [],
  notes: [],
}
const inReview: GrantApplicationDetails = {
  ...received,
  status: 'IN_REVIEW',
  allowedNextStatuses: ['APPROVED', 'REJECTED'],
  version: 1,
}
const newApplication = {
  organizationNumber: received.organizationNumber,
  applicantName: received.applicantName,
  applicantEmail: received.applicantEmail,
  amount: received.amount,
  purpose: received.purpose,
}

let store: AppStore
let current: GrantApplicationDetails
let etag: string
let listUrl: URL
// Number of times each query has reached the server
let requests: { list: number; details: number; statistics: number }

beforeEach(() => {
  store = createStore()
  current = received
  etag = '"a"'
  requests = { list: 0, details: 0, statistics: 0 }

  server.use(
    http.get('/api/grant-applications', ({ request }) => {
      requests.list++
      listUrl = new URL(request.url)
      return HttpResponse.json({
        content: [],
        page: { size: 20, number: 0, totalElements: 0, totalPages: 0 },
      })
    }),
    http.get(`/api/grant-applications/${ID}`, () => {
      requests.details++
      return HttpResponse.json(current, { headers: { ETag: etag } })
    }),
    http.get('/api/statistics', () => {
      requests.statistics++
      return HttpResponse.json({
        byStatus: [],
        applicationCount: 0,
        totalAmount: 0,
      })
    }),
  )
})

// The subscriptions stay active, as they do while a component shows the data
async function loadEverything() {
  await Promise.all([
    store.dispatch(listGrantApplications.initiate({})),
    store.dispatch(getGrantApplication.initiate(ID)),
    store.dispatch(getStatistics.initiate()),
  ])
  expect(requests).toEqual({ list: 1, details: 1, statistics: 1 })
}

function cachedApplication() {
  return getGrantApplication.select(ID)(store.getState()).data
}

async function allRequestsToSettle() {
  await vi.waitFor(() => {
    const { queries } = store.getState().api
    expect(
      Object.values(queries).every((query) => query?.status === 'fulfilled'),
    ).toBe(true)
  })
}

function problem(status: number, body: object) {
  return HttpResponse.json(
    { status, ...body },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  )
}

describe('listing', () => {
  it('sends the filter and paging, and leaves out what is not set', async () => {
    await store.dispatch(
      listGrantApplications.initiate({
        status: 'IN_REVIEW',
        page: 2,
        size: undefined,
      }),
    )

    expect(listUrl.search).toBe('?status=IN_REVIEW&page=2')
  })
})

describe('getting an application', () => {
  it('bypasses the browser cache, where a new note would be missing', async () => {
    // MSW does not pass the cache mode on to its handlers
    const fetch = vi.spyOn(globalThis, 'fetch')

    await store.dispatch(getGrantApplication.initiate(ID))

    const request = fetch.mock.calls[0][0] as Request
    fetch.mockRestore()
    expect(request.cache).toBe('no-store')
  })
})

describe('creating', () => {
  it('returns the application with its ETag and refreshes list and statistics', async () => {
    // Given
    await loadEverything()
    let body: unknown
    server.use(
      http.post('/api/grant-applications', async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(received, {
          status: 201,
          headers: { ETag: '"a"' },
        })
      }),
    )

    // When
    const result = await store.dispatch(
      createGrantApplication.initiate(newApplication),
    )

    // Then
    expect(result.data).toEqual({ ...received, etag: '"a"' })
    expect(body).toEqual(newApplication)
    await vi.waitFor(() =>
      expect(requests).toEqual({ list: 2, details: 1, statistics: 2 }),
    )
  })

  it('returns field errors and refreshes nothing when it is rejected', async () => {
    // Given
    await loadEverything()
    server.use(
      http.post('/api/grant-applications', () =>
        problem(400, {
          title: 'Invalid request',
          detail: 'One or more fields are invalid.',
          errors: { purpose: ['must not be blank'] },
        }),
      ),
    )

    // When
    const result = await store.dispatch(
      createGrantApplication.initiate({ ...newApplication, purpose: '' }),
    )

    // Then
    expect(result.error).toEqual({
      status: 400,
      title: 'Invalid request',
      detail: 'One or more fields are invalid.',
      fieldErrors: { purpose: ['must not be blank'] },
    })
    await allRequestsToSettle()
    expect(requests).toEqual({ list: 1, details: 1, statistics: 1 })
  })

  it('has no status when case-api cannot be reached', async () => {
    server.use(http.post('/api/grant-applications', () => HttpResponse.error()))

    const result = await store.dispatch(
      createGrantApplication.initiate(newApplication),
    )

    expect(result.error).toEqual({ status: null, fieldErrors: {} })
  })
})

describe('changing status', () => {
  it('sends the ETag as If-Match and gets the new one', async () => {
    // Given
    await loadEverything()
    let ifMatch: string | null = null
    let body: unknown
    server.use(
      http.post(`/api/grant-applications/${ID}/status`, async ({ request }) => {
        ifMatch = request.headers.get('If-Match')
        body = await request.json()
        current = inReview
        etag = '"b"'
        return HttpResponse.json(current, { headers: { ETag: etag } })
      }),
    )

    // When
    const result = await store.dispatch(
      changeStatus.initiate({
        id: ID,
        etag: cachedApplication()!.etag,
        status: 'IN_REVIEW',
        reason: 'Tildelt saksbehandler',
      }),
    )

    // Then
    expect(ifMatch).toBe('"a"')
    expect(body).toEqual({
      status: 'IN_REVIEW',
      reason: 'Tildelt saksbehandler',
    })
    expect(result.data?.etag).toBe('"b"')
    await vi.waitFor(() =>
      expect(cachedApplication()).toEqual({ ...inReview, etag: '"b"' }),
    )
    await vi.waitFor(() =>
      expect(requests).toEqual({ list: 2, details: 2, statistics: 2 }),
    )
  })

  it('fetches the application again when someone else has changed it', async () => {
    // Given
    await loadEverything()
    server.use(
      http.post(`/api/grant-applications/${ID}/status`, () =>
        problem(412, { title: 'Grant application has been modified' }),
      ),
    )
    const outdated = cachedApplication()!.etag
    current = inReview
    etag = '"b"'

    // When
    const result = await store.dispatch(
      changeStatus.initiate({
        id: ID,
        etag: outdated,
        status: 'IN_REVIEW',
        reason: 'Tildelt saksbehandler',
      }),
    )

    // Then
    expect(result.error).toMatchObject({ status: 412 })
    await vi.waitFor(() =>
      expect(cachedApplication()).toEqual({ ...inReview, etag: '"b"' }),
    )
  })
})

describe('adding a note', () => {
  it('refreshes only the application', async () => {
    // Given
    await loadEverything()
    const note = {
      id: '0199f3a2-6d2f-7c4e-8b5a-3f9d7e2c1b88',
      text: 'Ringte søker',
      createdAt: '2026-10-19T09:00:00Z',
    }
    let body: unknown
    server.use(
      http.post(`/api/grant-applications/${ID}/notes`, async ({ request }) => {
        body = await request.json()
        current = { ...received, notes: [note] }
        return HttpResponse.json(note, { status: 201 })
      }),
    )

    // When
    const result = await store.dispatch(
      addNote.initiate({ id: ID, text: 'Ringte søker' }),
    )

    // Then
    expect(result.data).toEqual(note)
    expect(body).toEqual({ text: 'Ringte søker' })
    await vi.waitFor(() => expect(cachedApplication()?.notes).toEqual([note]))
    await allRequestsToSettle()
    expect(requests).toEqual({ list: 1, details: 2, statistics: 1 })
  })
})
