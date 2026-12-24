import { type MouseEvent, useEffect, useRef } from 'react'
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router'

export function Layout() {
  const main = useRef<HTMLElement>(null)
  const { pathname } = useLocation()
  const previousPathname = useRef(pathname)

  // The link that was used is gone on the new page, so focus and screen readers would otherwise be
  // left at the top of the document. Only the path counts: a new filter or list page is the same page.
  useEffect(() => {
    if (pathname !== previousPathname.current) {
      previousPathname.current = pathname
      // ScrollRestoration decides the scroll position
      main.current?.querySelector('h1')?.focus({ preventScroll: true })
    }
  }, [pathname])

  // Moves the focus without adding #main to the URL and the history
  function skipToMain(event: MouseEvent) {
    event.preventDefault()
    main.current?.focus()
  }

  return (
    <>
      <a href="#main" className="skip-link" onClick={skipToMain}>
        Hopp til hovedinnholdet
      </a>
      <header>
        <Link to="/">Saksgang</Link>
      </header>
      <main id="main" ref={main} tabIndex={-1}>
        <Outlet />
      </main>
      <ScrollRestoration />
    </>
  )
}
