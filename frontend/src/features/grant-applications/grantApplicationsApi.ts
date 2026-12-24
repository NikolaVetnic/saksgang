import type { FetchBaseQueryMeta } from '@reduxjs/toolkit/query/react'
import { api } from '../../app/api.ts'
import type {
  AddNoteArgs,
  ChangeStatusArgs,
  CreateGrantApplicationRequest,
  GrantApplicationDetails,
  GrantApplicationPage,
  GrantApplicationWithETag,
  ListGrantApplicationsParams,
  NoteEntry,
} from './types.ts'

const LIST = { type: 'GrantApplication', id: 'LIST' } as const

export const grantApplicationsApi = api.injectEndpoints({
  endpoints: (build) => ({
    listGrantApplications: build.query<
      GrantApplicationPage,
      ListGrantApplicationsParams
    >({
      query: (params) => ({
        url: '/grant-applications',
        params: { ...params },
      }),
      providesTags: [LIST],
      // Long enough to read a case and come back to the same place in the list. The page still fetches
      // a fresh list every time it is opened.
      keepUnusedDataFor: 600,
    }),
    getGrantApplication: build.query<GrantApplicationWithETag, string>({
      query: (id) => `/grant-applications/${id}`,
      transformResponse: withETag,
      providesTags: (_result, _error, id) => [{ type: 'GrantApplication', id }],
    }),
    createGrantApplication: build.mutation<
      GrantApplicationWithETag,
      CreateGrantApplicationRequest
    >({
      query: (body) => ({ url: '/grant-applications', method: 'POST', body }),
      transformResponse: withETag,
      invalidatesTags: (_result, error) => (error ? [] : [LIST, 'Statistics']),
    }),
    changeStatus: build.mutation<GrantApplicationWithETag, ChangeStatusArgs>({
      query: ({ id, etag, ...body }) => ({
        url: `/grant-applications/${id}/status`,
        method: 'POST',
        headers: { 'If-Match': etag },
        body,
      }),
      transformResponse: withETag,
      // Also after an error: 409 and 412 mean that the cached application is outdated
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'GrantApplication', id },
        LIST,
        'Statistics',
      ],
    }),
    addNote: build.mutation<NoteEntry, AddNoteArgs>({
      query: ({ id, ...body }) => ({
        url: `/grant-applications/${id}/notes`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, error, { id }) =>
        error ? [] : [{ type: 'GrantApplication', id }],
    }),
  }),
})

// RTK Query only exposes the body by default, so the ETag is copied from the response headers
function withETag(
  details: GrantApplicationDetails,
  meta: FetchBaseQueryMeta | undefined,
): GrantApplicationWithETag {
  const etag = meta?.response?.headers.get('ETag')
  if (!etag) {
    throw new Error('The response has no ETag')
  }
  return { ...details, etag }
}

export const {
  useListGrantApplicationsQuery,
  useGetGrantApplicationQuery,
  useCreateGrantApplicationMutation,
  useChangeStatusMutation,
  useAddNoteMutation,
} = grantApplicationsApi
