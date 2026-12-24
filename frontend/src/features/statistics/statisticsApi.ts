import { api } from '../../app/api.ts'
import type { GrantApplicationStatus } from '../grant-applications/types.ts'

export interface StatusCount {
  status: GrantApplicationStatus
  applicationCount: number
  totalAmount: number
}

export interface GrantApplicationStatistics {
  byStatus: StatusCount[]
  applicationCount: number
  totalAmount: number
}

export const statisticsApi = api.injectEndpoints({
  endpoints: (build) => ({
    getStatistics: build.query<GrantApplicationStatistics, void>({
      query: () => '/statistics',
      providesTags: ['Statistics'],
    }),
  }),
})

export const { useGetStatisticsQuery } = statisticsApi
