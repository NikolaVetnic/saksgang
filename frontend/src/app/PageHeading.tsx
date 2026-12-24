import { type Ref, useEffect } from 'react'

const SITE = 'Saksgang'

/** The h1 of a page, which also names the browser tab. Can receive focus from scripts. */
export function PageHeading({
  text,
  ref,
}: {
  text: string
  ref?: Ref<HTMLHeadingElement>
}) {
  useEffect(() => {
    document.title = text === SITE ? SITE : `${text} – ${SITE}`
  }, [text])

  return (
    <h1 ref={ref} tabIndex={-1}>
      {text}
    </h1>
  )
}
