import { type ChangeEvent, type SubmitEvent, useState } from 'react'
import { PageHeading } from '../../app/PageHeading.tsx'
import {
  EMPTY_FORM,
  FIELD_NAMES,
  type FormErrors,
  toFormErrors,
  toRequest,
  validate,
} from './applicationForm.ts'
import { FormField } from './FormField.tsx'
import { useCreateGrantApplicationMutation } from './grantApplicationsApi.ts'
import type { GrantApplicationDetails } from './types.ts'

export function ApplicationForm({
  onSubmitted,
}: {
  onSubmitted: (application: GrantApplicationDetails) => void
}) {
  const [values, setValues] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState<FormErrors>({ fields: {} })
  const [createApplication, { isLoading }] = useCreateGrantApplicationMutation()

  function handleChange({
    target,
  }: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setValues((current) => ({ ...current, [target.name]: target.value }))
  }

  function showErrors(form: HTMLFormElement, newErrors: FormErrors) {
    setErrors(newErrors)
    const firstInvalid = FIELD_NAMES.find((name) => newErrors.fields[name])
    if (firstInvalid) {
      form.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus()
    }
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isLoading) {
      return
    }
    const form = event.currentTarget
    const request = toRequest(values)
    const fields = validate(request)
    if (Object.keys(fields).length > 0) {
      showErrors(form, { fields })
      return
    }

    setErrors({ fields: {} })
    const result = await createApplication(request)
    if (result.error) {
      showErrors(form, toFormErrors(result.error))
    } else {
      onSubmitted(result.data)
    }
  }

  function field(name: (typeof FIELD_NAMES)[number]) {
    return {
      name,
      value: values[name],
      error: errors.fields[name],
      onChange: handleChange,
    }
  }

  return (
    <>
      <PageHeading text="Søk om tilskudd" />
      <p>Du søker på vegne av en organisasjon. Alle feltene må fylles ut.</p>
      {/* noValidate: the browser's own messages would replace ours */}
      <form noValidate onSubmit={handleSubmit}>
        <FormField
          {...field('organizationNumber')}
          label="Organisasjonsnummer"
          hint="Ni sifre. Vi henter navnet fra Enhetsregisteret."
          inputMode="numeric"
        />
        <FormField
          {...field('applicantName')}
          label="Navnet ditt"
          autoComplete="name"
        />
        <FormField
          {...field('applicantEmail')}
          label="E-post"
          type="email"
          autoComplete="email"
        />
        <FormField
          {...field('amount')}
          label="Beløp"
          hint="I hele kroner, for eksempel 25 000."
          inputMode="numeric"
        />
        <FormField
          {...field('purpose')}
          label="Formål"
          hint="Hva skal pengene brukes til?"
          multiline
        />
        {/* Always rendered, so that screen readers notice when the message appears */}
        <div role="alert" className="error">
          {errors.form}
        </div>
        {/* aria-disabled instead of disabled, which would make the button lose focus */}
        <button type="submit" aria-disabled={isLoading}>
          {isLoading ? 'Sender …' : 'Send søknad'}
        </button>
      </form>
    </>
  )
}
