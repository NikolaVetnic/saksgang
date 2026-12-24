// Mirrors the request and response records in case-api

export type GrantApplicationStatus =
  'RECEIVED' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED'

export interface GrantApplicationSummary {
  id: string
  organizationNumber: string
  organizationName: string
  applicantName: string
  amount: number
  status: GrantApplicationStatus
  createdAt: string
}

export interface GrantApplicationPage {
  content: GrantApplicationSummary[]
  page: {
    size: number
    number: number
    totalElements: number
    totalPages: number
  }
}

export interface StatusChangeEntry {
  fromStatus: GrantApplicationStatus
  toStatus: GrantApplicationStatus
  reason: string
  changedAt: string
}

export interface NoteEntry {
  id: string
  text: string
  createdAt: string
}

export interface GrantApplicationDetails extends GrantApplicationSummary {
  applicantEmail: string
  purpose: string
  allowedNextStatuses: GrantApplicationStatus[]
  updatedAt: string
  version: number
  statusHistory: StatusChangeEntry[]
  notes: NoteEntry[]
}

/** The details together with the ETag they were served with, which a status change must send back. */
export interface GrantApplicationWithETag extends GrantApplicationDetails {
  etag: string
}

export interface ListGrantApplicationsParams {
  status?: GrantApplicationStatus
  /** Zero-based. */
  page?: number
  size?: number
}

export interface CreateGrantApplicationRequest {
  organizationNumber: string
  applicantName: string
  applicantEmail: string
  amount: number
  purpose: string
}

export interface ChangeStatusArgs {
  id: string
  etag: string
  status: GrantApplicationStatus
  reason: string
}

export interface AddNoteArgs {
  id: string
  text: string
}
