import { useEffect, useRef } from 'react'
import { PageHeading } from '../../app/PageHeading.tsx'
import { formatNumber } from './format.ts'
import type { GrantApplicationDetails } from './types.ts'

export function ApplicationReceipt({
  application,
}: {
  application: GrantApplicationDetails
}) {
  const heading = useRef<HTMLHeadingElement>(null)

  // The form with the focused button is gone, so focus would otherwise be lost
  useEffect(() => {
    heading.current?.focus()
  }, [])

  return (
    <>
      <PageHeading ref={heading} text="Søknaden er sendt" />
      <p>Vi har mottatt søknaden. Ta vare på saksnummeret.</p>
      <dl>
        <dt>Organisasjon</dt>
        <dd>{application.organizationName}</dd>
        <dt>Beløp</dt>
        <dd>{formatNumber(application.amount)} kroner</dd>
        <dt>Saksnummer</dt>
        <dd>{application.id}</dd>
      </dl>
    </>
  )
}
