import type { GrantApplicationStatus } from './types.ts'

export const STATUS_LABELS: Record<GrantApplicationStatus, string> = {
  RECEIVED: 'Mottatt',
  IN_REVIEW: 'Under behandling',
  APPROVED: 'Innvilget',
  REJECTED: 'Avslått',
}
