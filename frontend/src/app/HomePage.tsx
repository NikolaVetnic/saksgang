import { Link } from 'react-router'
import { PageHeading } from './PageHeading.tsx'

export function HomePage() {
  return (
    <>
      <PageHeading text="Saksgang" />
      <p>Søk om tilskudd og følg saken fra mottak til vedtak.</p>
      <p>
        <Link to="/soknad">Søk om tilskudd</Link>
      </p>
      <p>
        <Link to="/saker">Behandle saker</Link>
      </p>
    </>
  )
}
