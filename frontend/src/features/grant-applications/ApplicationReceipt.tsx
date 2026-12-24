import { useEffect, useRef } from 'react'
import type { GrantApplicationDetails } from './types.ts'

const kroner = new Intl.NumberFormat('nb-NO')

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
      <h1 ref={heading} tabIndex={-1}>
        Søknaden er sendt
      </h1>
      <p>Vi har mottatt søknaden. Ta vare på saksnummeret.</p>
      <dl>
        <dt>Organisasjon</dt>
        <dd>{application.organizationName}</dd>
        <dt>Beløp</dt>
        <dd>{kroner.format(application.amount)} kroner</dd>
        <dt>Saksnummer</dt>
        <dd>{application.id}</dd>
      </dl>
    </>
  )
}
