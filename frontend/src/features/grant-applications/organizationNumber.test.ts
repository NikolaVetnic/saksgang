import { describe, expect, it } from 'vitest'
import { isValidOrganizationNumber } from './organizationNumber.ts'

// The same examples as OrganizationNumberValidatorTest in case-api
describe('isValidOrganizationNumber', () => {
  it.each(['974760673', '123456785'])('accepts %s', (value) => {
    expect(isValidOrganizationNumber(value)).toBe(true)
  })

  it('accepts check digit 0 when the remainder is 0', () => {
    expect(isValidOrganizationNumber('011000010')).toBe(true)
  })

  it('rejects a wrong check digit', () => {
    expect(isValidOrganizationNumber('974760674')).toBe(false)
  })

  it.each(['000000060', '000000061', '000000065', '000000069'])(
    'rejects %s, where the remainder is 1',
    (value) => {
      expect(isValidOrganizationNumber(value)).toBe(false)
    },
  )

  it.each(['', '97476067', '9747606730', '97476067a', '974 760 673'])(
    'rejects "%s", which is not exactly nine digits',
    (value) => {
      expect(isValidOrganizationNumber(value)).toBe(false)
    },
  )
})
