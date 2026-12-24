import { useRef } from 'react'
import { Link, useSearchParams } from 'react-router'
import { PageHeading } from '../../app/PageHeading.tsx'
import { CaseTable } from './CaseTable.tsx'
import { formatNumber } from './format.ts'
import { useListGrantApplicationsQuery } from './grantApplicationsApi.ts'
import { listPath, parseListParams, STATUSES } from './listParams.ts'
import { STATUS_LABELS } from './statusLabels.ts'
import type { GrantApplicationPage, GrantApplicationStatus } from './types.ts'

const PAGE_SIZE = 20

export function CaseListPage() {
  const [searchParams] = useSearchParams()
  const { status, page } = parseListParams(searchParams)
  const heading = useRef<HTMLHeadingElement>(null)

  // currentData, unlike data, is empty while another filter or page loads, so old rows are never
  // shown under a new filter
  const { currentData, isError, refetch } = useListGrantApplicationsQuery(
    { status, page: page - 1, size: PAGE_SIZE },
    // Other case officers may have changed something since the list was cached
    { refetchOnMountOrArgChange: true },
  )
  const list = isError ? undefined : currentData

  // For controls that disappear when used, which would otherwise lose the focus
  function focusHeading() {
    heading.current?.focus()
  }

  return (
    <>
      <PageHeading ref={heading} text="Saker" />
      <StatusFilter selected={status} />
      {/* Always rendered, so that screen readers notice when the text changes */}
      <p role="status">{!isError && describe(list, status)}</p>
      {isError && (
        <div role="alert">
          <p className="error">Vi klarte ikke å hente sakene.</p>
          <button
            type="button"
            onClick={() => {
              focusHeading()
              refetch()
            }}
          >
            Prøv igjen
          </button>
        </div>
      )}
      {list && list.content.length > 0 && <CaseTable cases={list.content} />}
      {list && list.content.length === 0 && list.page.totalElements > 0 && (
        <Link to={listPath({ status, page: 1 })} onClick={focusHeading}>
          Gå til første side
        </Link>
      )}
      {list && list.content.length > 0 && list.page.totalPages > 1 && (
        <nav aria-label="Sider" className="pagination">
          {page > 1 && (
            <Link
              to={listPath({ status, page: page - 1 })}
              onClick={focusHeading}
            >
              Forrige
            </Link>
          )}
          <span>
            Side {page} av {formatNumber(list.page.totalPages)}
          </span>
          {page < list.page.totalPages && (
            <Link
              to={listPath({ status, page: page + 1 })}
              onClick={focusHeading}
            >
              Neste
            </Link>
          )}
        </nav>
      )}
    </>
  )
}

function StatusFilter({ selected }: { selected?: GrantApplicationStatus }) {
  return (
    <nav aria-label="Filtrer på status">
      <ul className="filter">
        {[undefined, ...STATUSES].map((status) => (
          <li key={status ?? 'all'}>
            <Link
              to={listPath({ status, page: 1 })}
              aria-current={status === selected ? 'true' : undefined}
            >
              {status ? STATUS_LABELS[status] : 'Alle'}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function describe(
  list: GrantApplicationPage | undefined,
  status: GrantApplicationStatus | undefined,
): string {
  if (!list) {
    return 'Laster saker …'
  }
  const { number, size, totalElements } = list.page
  if (totalElements === 0) {
    return status
      ? `Ingen saker har statusen «${STATUS_LABELS[status]}».`
      : 'Det er ingen saker ennå.'
  }
  if (list.content.length === 0) {
    return 'Denne siden finnes ikke.'
  }
  if (totalElements === 1) {
    return 'Viser 1 sak'
  }
  const first = number * size + 1
  const last = first + list.content.length - 1
  return `Viser ${formatNumber(first)}–${formatNumber(last)} av ${formatNumber(totalElements)} saker`
}
