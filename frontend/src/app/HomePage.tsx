import { Link } from 'react-router'

export function HomePage() {
  return (
    <>
      <h1>Saksgang</h1>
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
