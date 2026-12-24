import {
  type BaseQueryFn,
  createApi,
  type FetchArgs,
  fetchBaseQuery,
  type FetchBaseQueryMeta,
} from '@reduxjs/toolkit/query/react'
import { type ApiError, toApiError } from './problemDetails.ts'

const fetchFromApi = fetchBaseQuery({
  // Absolute because Request in Node, which runs the tests, rejects relative URLs
  baseUrl: new URL('/api', window.location.origin).href,
  // RTK Query is the cache. The browser's own would send If-None-Match and show an old copy after a
  // new note, because notes do not change the ETag (ADR 0006).
  cache: 'no-store',
})

const baseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  ApiError,
  object,
  FetchBaseQueryMeta
> = async (args, queryApi, extraOptions) => {
  const result = await fetchFromApi(args, queryApi, extraOptions)
  return result.error
    ? { error: toApiError(result.error), meta: result.meta }
    : { data: result.data, meta: result.meta }
}

// Features add their endpoints with api.injectEndpoints()
export const api = createApi({
  baseQuery,
  tagTypes: ['GrantApplication', 'Statistics'],
  endpoints: () => ({}),
})
