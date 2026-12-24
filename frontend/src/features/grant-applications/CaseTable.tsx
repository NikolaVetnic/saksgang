import { Link } from 'react-router'
import { formatDate, formatNumber } from './format.ts'
import { STATUS_LABELS } from './statusLabels.ts'
import type { GrantApplicationSummary } from './types.ts'

export function CaseTable({ cases }: { cases: GrantApplicationSummary[] }) {
  return (
    // Scrolls sideways on narrow screens. Focusable, so that the arrow keys can scroll it.
    <div
      role="region"
      aria-label="Tabell med saker"
      tabIndex={0}
      className="table-scroll"
    >
      <table>
        <thead>
          <tr>
            <th scope="col">Organisasjon</th>
            <th scope="col" className="number">
              Beløp (kr)
            </th>
            <th scope="col">Status</th>
            <th scope="col">Sendt inn</th>
          </tr>
        </thead>
        <tbody>
          {cases.map(({ id, organizationName, amount, status, createdAt }) => (
            <tr key={id}>
              <th scope="row">
                <Link to={`/saker/${id}`}>{organizationName}</Link>
              </th>
              <td className="number">{formatNumber(amount)}</td>
              <td>{STATUS_LABELS[status]}</td>
              <td>
                <time dateTime={createdAt}>{formatDate(createdAt)}</time>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
