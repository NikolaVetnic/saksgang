import { http, HttpResponse } from 'msw'
import type {
  GrantApplicationDetails,
  GrantApplicationStatus,
  GrantApplicationSummary,
} from '../features/grant-applications/types.ts'
import { server } from './server.ts'

const URL = '/api/grant-applications/case-1'

export const receivedCase: GrantApplicationDetails = {
  id: 'case-1',
  organizationNumber: '974760673',
  organizationName: 'Fjellheim Idrettslag',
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

export const caseInReview: GrantApplicationDetails = {
  ...receivedCase,
  status: 'IN_REVIEW',
  allowedNextStatuses: ['APPROVED', 'REJECTED'],
  version: 1,
  statusHistory: [
    {
      fromStatus: 'RECEIVED',
      toStatus: 'IN_REVIEW',
      reason: 'Tildelt saksbehandler',
      changedAt: '2026-10-20T09:15:00Z',
    },
  ],
}

/** Serves all the cases on one page, whatever the filter is. */
export function serveList(cases: GrantApplicationSummary[]) {
  server.use(
    http.get('/api/grant-applications', () =>
      HttpResponse.json({
        content: cases,
        page: {
          number: 0,
          size: 20,
          totalElements: cases.length,
          totalPages: Math.ceil(cases.length / 20),
        },
      }),
    ),
  )
}

/** Serves one case at /saker/case-1 and checks If-Match like case-api. */
export function serveCase(initial: GrantApplicationDetails) {
  let current = initial
  const statusRequests: { ifMatch: string | null; body: unknown }[] = []
  const etag = () => `"${current.version}"`

  function changeStatus(status: GrantApplicationStatus, reason: string) {
    current = {
      ...current,
      status,
      allowedNextStatuses:
        status === 'IN_REVIEW' ? ['APPROVED', 'REJECTED'] : [],
      version: current.version + 1,
      statusHistory: [
        ...current.statusHistory,
        {
          fromStatus: current.status,
          toStatus: status,
          reason,
          changedAt: '2026-10-21T10:00:00Z',
        },
      ],
    }
  }

  server.use(
    http.get(URL, () =>
      HttpResponse.json(current, { headers: { ETag: etag() } }),
    ),
    http.post(`${URL}/status`, async ({ request }) => {
      const body = (await request.json()) as {
        status: GrantApplicationStatus
        reason: string
      }
      const ifMatch = request.headers.get('If-Match')
      statusRequests.push({ ifMatch, body })
      if (ifMatch !== etag()) {
        return problem(412)
      }
      changeStatus(body.status, body.reason)
      return HttpResponse.json(current, { headers: { ETag: etag() } })
    }),
    http.post(`${URL}/notes`, async ({ request }) => {
      const { text } = (await request.json()) as { text: string }
      const note = {
        id: `note-${current.notes.length + 1}`,
        text,
        createdAt: '2026-10-21T11:00:00Z',
      }
      current = { ...current, notes: [...current.notes, note] }
      return HttpResponse.json(note, { status: 201 })
    }),
  )

  return {
    statusRequests,
    /** Changes the case behind the back of the user. */
    changeStatusAsColleague: changeStatus,
  }
}

export function problem(status: number, body: object = {}) {
  return HttpResponse.json(
    { status, ...body },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  )
}
