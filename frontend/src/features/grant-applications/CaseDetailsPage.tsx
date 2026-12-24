import { useRef } from 'react'
import { Link, useParams } from 'react-router'
import { PageHeading } from '../../app/PageHeading.tsx'
import { AddNoteForm } from './AddNoteForm.tsx'
import { CaseDetails } from './CaseDetails.tsx'
import { CaseNotes } from './CaseNotes.tsx'
import { ChangeStatusForm } from './ChangeStatusForm.tsx'
import { useGetGrantApplicationQuery } from './grantApplicationsApi.ts'
import { StatusHistory } from './StatusHistory.tsx'

export function CaseDetailsPage() {
  const { id = '' } = useParams()
  const heading = useRef<HTMLHeadingElement>(null)
  const { currentData, error, refetch } = useGetGrantApplicationQuery(id, {
    // Another case officer may have changed the case since it was cached
    refetchOnMountOrArgChange: true,
  })
  // 400 is an id that is not a UUID, which to the user is just another case that does not exist
  const isNotFound =
    error !== undefined &&
    'fieldErrors' in error &&
    (error.status === 404 || error.status === 400)

  return (
    <>
      <p>
        <Link to="/saker">Til sakslisten</Link>
      </p>
      <PageHeading
        ref={heading}
        text={
          currentData?.organizationName ??
          (isNotFound ? 'Fant ikke saken' : 'Sak')
        }
      />
      {/* Always rendered, so that screen readers notice when the text changes */}
      <p role="status" className={currentData && 'visually-hidden'}>
        {currentData
          ? `Saken fra ${currentData.organizationName} er lastet.`
          : !error && 'Laster saken …'}
      </p>
      {isNotFound && <p>Kontroller at lenken er riktig.</p>}
      {error && !isNotFound && (
        <div role="alert">
          <p className="error">
            {currentData
              ? 'Vi klarte ikke å oppdatere saken. Opplysningene under kan være utdaterte.'
              : 'Vi klarte ikke å hente saken.'}
          </p>
          <button
            type="button"
            onClick={() => {
              // The button disappears, which would otherwise lose the focus
              heading.current?.focus()
              refetch()
            }}
          >
            Prøv igjen
          </button>
        </div>
      )}
      {/* Stays while the case is fetched again, so that what is typed in the forms is kept */}
      {currentData && (
        <div key={id}>
          <CaseDetails application={currentData} />
          <ChangeStatusForm application={currentData} />
          <StatusHistory changes={currentData.statusHistory} />
          <CaseNotes notes={currentData.notes} />
          <AddNoteForm id={id} />
        </div>
      )}
    </>
  )
}
