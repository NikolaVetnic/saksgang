import { Link } from 'react-router'
import { PageHeading } from './PageHeading.tsx'

export function NotFoundPage() {
  return (
    <>
      <PageHeading text="Fant ikke siden" />
      <p>
        <Link to="/">Gå til forsiden</Link>
      </p>
    </>
  )
}
