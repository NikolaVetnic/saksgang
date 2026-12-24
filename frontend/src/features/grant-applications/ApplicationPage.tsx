import { useState } from 'react'
import { ApplicationForm } from './ApplicationForm.tsx'
import { ApplicationReceipt } from './ApplicationReceipt.tsx'
import type { GrantApplicationDetails } from './types.ts'

export function ApplicationPage() {
  const [submitted, setSubmitted] = useState<GrantApplicationDetails>()

  return submitted ? (
    <ApplicationReceipt application={submitted} />
  ) : (
    <ApplicationForm onSubmitted={setSubmitted} />
  )
}
