import { formatDateTime } from './format.ts'
import { STATUS_LABELS } from './statusLabels.ts'
import type { StatusChangeEntry } from './types.ts'

export function StatusHistory({ changes }: { changes: StatusChangeEntry[] }) {
  return (
    <section aria-labelledby="history-heading">
      <h2 id="history-heading">Statushistorikk</h2>
      {changes.length === 0 ? (
        <p>Statusen er ikke endret ennå.</p>
      ) : (
        <ol className="entries">
          {/* A status is never entered twice, so it identifies the change */}
          {changes.map(({ fromStatus, toStatus, reason, changedAt }) => (
            <li key={toStatus}>
              <p className="hint">
                <time dateTime={changedAt}>{formatDateTime(changedAt)}</time>
              </p>
              <p>
                Fra {STATUS_LABELS[fromStatus]} til {STATUS_LABELS[toStatus]}
              </p>
              <p className="free-text">{reason}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
