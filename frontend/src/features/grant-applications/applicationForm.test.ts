import { describe, expect, it } from 'vitest'
import {
  type FieldName,
  type FormValues,
  toFormErrors,
  toRequest,
  validate,
} from './applicationForm.ts'

const valid: FormValues = {
  organizationNumber: '974 760 673',
  applicantName: ' Ola Nordmann ',
  applicantEmail: 'ola.nordmann@example.com',
  amount: '25 000',
  purpose: 'Nye drakter til barnelaget',
}

function invalidFields(values: Partial<FormValues>) {
  return Object.keys(validate(toRequest({ ...valid, ...values })))
}

describe('toRequest', () => {
  it('removes spaces that are only there for readability', () => {
    expect(toRequest(valid)).toEqual({
      organizationNumber: '974760673',
      applicantName: 'Ola Nordmann',
      applicantEmail: 'ola.nordmann@example.com',
      amount: 25_000,
      purpose: 'Nye drakter til barnelaget',
    })
  })
})

describe('validate', () => {
  it('accepts a valid application', () => {
    expect(invalidFields({})).toEqual([])
  })

  it.each<[FieldName, string]>([
    ['organizationNumber', '974760674'],
    ['applicantName', '   '],
    ['applicantName', 'a'.repeat(256)],
    ['applicantEmail', 'ola.nordmann'],
    ['applicantEmail', `${'a'.repeat(250)}@b.no`],
    ['amount', ''],
    ['amount', '0'],
    ['amount', '-100'],
    ['amount', '99,50'],
    ['amount', '1e3'],
    ['amount', '99999999999999999999'],
    ['purpose', ''],
    ['purpose', 'a'.repeat(2001)],
  ])('rejects %s "%.20s"', (name, value) => {
    expect(invalidFields({ [name]: value })).toEqual([name])
  })

  it.each<[FieldName, string]>([
    ['applicantName', 'a'.repeat(255)],
    ['purpose', 'a'.repeat(2000)],
  ])('accepts %s at the maximum length', (name, value) => {
    expect(invalidFields({ [name]: value })).toEqual([])
  })
})

describe('toFormErrors', () => {
  it('shows a general message when the server rejects an unknown field', () => {
    const errors = toFormErrors({
      status: 400,
      fieldErrors: { somethingNew: ['must not be null'] },
    })

    expect(errors.fields).toEqual({})
    expect(errors.form).toMatch(/Noe gikk galt/)
  })
})
