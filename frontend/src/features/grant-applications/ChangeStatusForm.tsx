import type { SerializedError } from '@reduxjs/toolkit'
import { type SubmitEvent, useRef, useState } from 'react'
import type { ApiError } from '../../app/problemDetails.ts'
import { FormField } from './FormField.tsx'
import { isValidText, MAX_TEXT_LENGTH } from './freeText.ts'
import { useChangeStatusMutation } from './grantApplicationsApi.ts'
import { STATUS_LABELS } from './statusLabels.ts'
import type {
  GrantApplicationStatus,
  GrantApplicationWithETag,
} from './types.ts'

interface Errors {
  status?: string
  reason?: string
  form?: string
}

const REASON_MESSAGE = `Skriv en begrunnelse med høyst ${MAX_TEXT_LENGTH} tegn.`

export function ChangeStatusForm({
  application: { id, etag, status: currentStatus, allowedNextStatuses },
}: {
  application: GrantApplicationWithETag
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const [chosen, setChosen] = useState<GrantApplicationStatus>()
  const [reason, setReason] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [confirmation, setConfirmation] = useState('')
  const [changeStatus, { isLoading }] = useChangeStatusMutation()
  const hasDecision = allowedNextStatuses.some(isDecision)
  // Someone else may have changed the case after the choice was made, so that it is no longer allowed
  const status = allowedNextStatuses.find((allowed) => allowed === chosen)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isLoading) {
      return
    }
    const form = event.currentTarget
    setConfirmation('')
    if (!status || !isValidText(reason)) {
      setErrors({
        status: status ? undefined : 'Velg en ny status.',
        reason: isValidText(reason) ? undefined : REASON_MESSAGE,
      })
      focusField(form, status ? 'reason' : 'status')
      return
    }

    setErrors({})
    const { error } = await changeStatus({
      id,
      etag,
      status,
      reason: reason.trim(),
    })
    if (!error) {
      setChosen(undefined)
      setReason('')
      setConfirmation(`Statusen er endret til «${STATUS_LABELS[status]}».`)
      heading.current?.focus()
      return
    }
    const newErrors = toErrors(error)
    setErrors(newErrors)
    if (newErrors.reason) {
      focusField(form, 'reason')
    } else if (isOutdated(error)) {
      // The case is fetched again, and the form disappears if it turns out to be decided
      heading.current?.focus()
    }
  }

  return (
    <section aria-labelledby="status-heading">
      <h2 id="status-heading" ref={heading} tabIndex={-1}>
        Endre status
      </h2>
      {/* Outside the form, which is gone once the case is decided */}
      <p role="status">{confirmation}</p>
      <div role="alert" className="error">
        {errors.form}
      </div>
      {allowedNextStatuses.length === 0 ? (
        <p>
          Saken er ferdig behandlet med statusen «{STATUS_LABELS[currentStatus]}
          », og kan ikke endres.
        </p>
      ) : (
        <form noValidate onSubmit={handleSubmit}>
          <fieldset
            className="field"
            aria-describedby={
              [hasDecision && 'status-hint', errors.status && 'status-error']
                .filter(Boolean)
                .join(' ') || undefined
            }
          >
            <legend>Ny status</legend>
            {allowedNextStatuses.map((allowed) => (
              <label key={allowed}>
                <input
                  type="radio"
                  name="status"
                  value={allowed}
                  required
                  checked={allowed === status}
                  onChange={() => setChosen(allowed)}
                />{' '}
                {STATUS_LABELS[allowed]}
              </label>
            ))}
            {hasDecision && (
              <p id="status-hint" className="hint">
                Et vedtak kan ikke endres etterpå.
              </p>
            )}
            {errors.status && (
              <p id="status-error" className="error">
                {errors.status}
              </p>
            )}
          </fieldset>
          <FormField
            name="reason"
            label="Begrunnelse"
            value={reason}
            error={errors.reason}
            onChange={({ target }) => setReason(target.value)}
            multiline
          />
          <button type="submit" aria-disabled={isLoading}>
            {isLoading ? 'Lagrer …' : 'Endre status'}
          </button>
        </form>
      )}
    </section>
  )
}

function focusField(form: HTMLFormElement, name: 'status' | 'reason') {
  form.querySelector<HTMLElement>(`[name="${name}"]`)?.focus()
}

function isDecision(status: GrantApplicationStatus): boolean {
  return status === 'APPROVED' || status === 'REJECTED'
}

function isOutdated(error: ApiError | SerializedError): boolean {
  return (
    'fieldErrors' in error && (error.status === 409 || error.status === 412)
  )
}

function toErrors(error: ApiError | SerializedError): Errors {
  if ('fieldErrors' in error) {
    if (error.status === 412) {
      return {
        form: 'Noen andre har endret saken. Du ser nå den oppdaterte saken.',
      }
    }
    if (error.status === 409) {
      return {
        form: 'Saken kan ikke få denne statusen nå. Se gjennom saken og prøv igjen.',
      }
    }
    if (error.fieldErrors.reason) {
      return { reason: REASON_MESSAGE }
    }
  }
  return {
    form: 'Noe gikk galt, og vi kan ikke bekrefte at statusen er endret. Prøv igjen senere.',
  }
}
