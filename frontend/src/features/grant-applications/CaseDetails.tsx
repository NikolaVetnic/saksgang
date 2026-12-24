import { formatDateTime, formatNumber } from './format.ts'
import { STATUS_LABELS } from './statusLabels.ts'
import type { GrantApplicationDetails } from './types.ts'

export function CaseDetails({
  application,
}: {
  application: GrantApplicationDetails
}) {
  return (
    <dl>
      <dt>Status</dt>
      <dd>{STATUS_LABELS[application.status]}</dd>
      <dt>Organisasjonsnummer</dt>
      <dd>{application.organizationNumber}</dd>
      <dt>Søker</dt>
      <dd>{application.applicantName}</dd>
      <dt>E-post</dt>
      <dd>{application.applicantEmail}</dd>
      <dt>Beløp</dt>
      <dd>{formatNumber(application.amount)} kroner</dd>
      <dt>Formål</dt>
      <dd className="free-text">{application.purpose}</dd>
      <dt>Sendt inn</dt>
      <dd>
        <time dateTime={application.createdAt}>
          {formatDateTime(application.createdAt)}
        </time>
      </dd>
    </dl>
  )
}
