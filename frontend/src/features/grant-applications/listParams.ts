import type { GrantApplicationStatus } from './types.ts'

export interface ListParams {
  status?: GrantApplicationStatus
  /** One-based, as shown to the user. The API counts from zero. */
  page: number
}

// The URLs are in Norwegian because users see them (ADR 0008)
const STATUS_SLUGS: Record<GrantApplicationStatus, string> = {
  RECEIVED: 'mottatt',
  IN_REVIEW: 'under-behandling',
  APPROVED: 'innvilget',
  REJECTED: 'avslatt',
}

export const STATUSES = Object.keys(STATUS_SLUGS) as GrantApplicationStatus[]

/** Falls back to the default for values that are missing or invalid, since anyone can edit a URL. */
export function parseListParams(searchParams: URLSearchParams): ListParams {
  const slug = searchParams.get('status')
  const page = searchParams.get('side') ?? ''
  return {
    status: STATUSES.find((status) => STATUS_SLUGS[status] === slug),
    page: /^[1-9]\d{0,4}$/.test(page) ? Number(page) : 1,
  }
}

export function listPath({ status, page }: ListParams): string {
  const searchParams = new URLSearchParams()
  if (status) {
    searchParams.set('status', STATUS_SLUGS[status])
  }
  if (page > 1) {
    searchParams.set('side', String(page))
  }
  const query = searchParams.toString()
  return query ? `/saker?${query}` : '/saker'
}
