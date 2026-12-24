import type { FetchBaseQueryError } from '@reduxjs/toolkit/query/react'

/** An error from case-api, read from RFC 9457 Problem Details when the response has them. */
export interface ApiError {
  /** The HTTP status, or null when no response was received. */
  status: number | null
  title?: string
  detail?: string
  /** Validation messages by field name. Empty when the error is not about specific fields. */
  fieldErrors: Record<string, string[]>
}

export function toApiError(error: FetchBaseQueryError): ApiError {
  if (error.status === 'PARSING_ERROR') {
    return { status: error.originalStatus, fieldErrors: {} }
  }
  if (typeof error.status !== 'number') {
    return { status: null, fieldErrors: {} }
  }
  const body = isRecord(error.data) ? error.data : {}
  return {
    status: error.status,
    title: stringOrUndefined(body.title),
    detail: stringOrUndefined(body.detail),
    fieldErrors: toFieldErrors(body.errors),
  }
}

function toFieldErrors(errors: unknown): Record<string, string[]> {
  if (!isRecord(errors)) {
    return {}
  }
  return Object.fromEntries(
    Object.entries(errors).filter((entry): entry is [string, string[]] =>
      isStringArray(entry[1]),
    ),
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function stringOrUndefined(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}
