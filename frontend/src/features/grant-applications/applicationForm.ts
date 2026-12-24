import type { SerializedError } from '@reduxjs/toolkit'
import type { ApiError } from '../../app/problemDetails.ts'
import { isValidOrganizationNumber } from './organizationNumber.ts'
import type { CreateGrantApplicationRequest } from './types.ts'

export type FieldName = keyof CreateGrantApplicationRequest
export type FormValues = Record<FieldName, string>
export type FieldErrors = Partial<Record<FieldName, string>>

export interface FormErrors {
  fields: FieldErrors
  /** A message that does not belong to a single field. */
  form?: string
}

/** In the order they are shown, which decides which invalid field gets focus. */
export const FIELD_NAMES: readonly FieldName[] = [
  'organizationNumber',
  'applicantName',
  'applicantEmail',
  'amount',
  'purpose',
]

export const EMPTY_FORM: FormValues = {
  organizationNumber: '',
  applicantName: '',
  applicantEmail: '',
  amount: '',
  purpose: '',
}

// Same limits as CreateGrantApplicationRequest in case-api
const MAX_NAME_LENGTH = 255
const MAX_EMAIL_LENGTH = 254
const MAX_PURPOSE_LENGTH = 2000

const INVALID_MESSAGES: Record<FieldName, string> = {
  organizationNumber: 'Skriv inn et gyldig organisasjonsnummer med ni sifre.',
  applicantName: `Skriv inn navnet ditt med høyst ${MAX_NAME_LENGTH} tegn.`,
  applicantEmail: 'Skriv inn en gyldig e-postadresse.',
  amount: 'Skriv inn et beløp i hele kroner, større enn 0.',
  purpose: `Beskriv formålet med høyst ${MAX_PURPOSE_LENGTH} tegn.`,
}

export function toRequest(values: FormValues): CreateGrantApplicationRequest {
  return {
    organizationNumber: withoutSpaces(values.organizationNumber),
    applicantName: values.applicantName.trim(),
    applicantEmail: values.applicantEmail.trim(),
    amount: toAmount(values.amount),
    purpose: values.purpose.trim(),
  }
}

export function validate(request: CreateGrantApplicationRequest): FieldErrors {
  const isValid: Record<FieldName, boolean> = {
    organizationNumber: isValidOrganizationNumber(request.organizationNumber),
    applicantName: hasLength(request.applicantName, MAX_NAME_LENGTH),
    // Only catches obvious mistakes; the server decides
    applicantEmail:
      hasLength(request.applicantEmail, MAX_EMAIL_LENGTH) &&
      /^[^\s@]+@[^\s@]+$/.test(request.applicantEmail),
    amount: Number.isSafeInteger(request.amount) && request.amount > 0,
    purpose: hasLength(request.purpose, MAX_PURPOSE_LENGTH),
  }
  return messagesFor(FIELD_NAMES.filter((name) => !isValid[name]))
}

/** The API answers in English, so its errors are translated to messages for the applicant here. */
export function toFormErrors(error: ApiError | SerializedError): FormErrors {
  if ('fieldErrors' in error) {
    const invalidFields = FIELD_NAMES.filter(
      (name) => name in error.fieldErrors,
    )
    if (invalidFields.length > 0) {
      return { fields: messagesFor(invalidFields) }
    }
    if (error.status === 422) {
      return {
        fields: {
          organizationNumber:
            'Organisasjonen finnes ikke i Enhetsregisteret, eller den er slettet.',
        },
      }
    }
    if (error.status === 503) {
      return {
        fields: {},
        form: 'Enhetsregisteret svarer ikke, så vi kan ikke kontrollere organisasjonen nå. Søknaden er ikke sendt. Prøv igjen senere.',
      }
    }
  }
  return {
    fields: {},
    form: 'Noe gikk galt, og vi kan ikke bekrefte at søknaden er sendt. Prøv igjen senere.',
  }
}

function messagesFor(names: FieldName[]): FieldErrors {
  return Object.fromEntries(names.map((name) => [name, INVALID_MESSAGES[name]]))
}

function hasLength(value: string, max: number): boolean {
  return value.length > 0 && value.length <= max
}

function toAmount(value: string): number {
  const digits = withoutSpaces(value)
  return /^\d+$/.test(digits) ? Number(digits) : NaN
}

function withoutSpaces(value: string): string {
  return value.replace(/\s/g, '')
}
