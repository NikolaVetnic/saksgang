const WEIGHTS = [3, 2, 7, 6, 5, 4, 3, 2]

/** Same rules as OrganizationNumberValidator in case-api: nine digits, the last a mod11 check digit. */
export function isValidOrganizationNumber(value: string): boolean {
  if (!/^\d{9}$/.test(value)) {
    return false
  }
  const digits = Array.from(value, Number)
  const sum = WEIGHTS.reduce(
    (total, weight, index) => total + weight * digits[index],
    0,
  )
  const remainder = sum % 11
  // Remainder 1 gives check digit 10, which no single digit can match
  const checkDigit = remainder === 0 ? 0 : 11 - remainder
  return digits[8] === checkDigit
}
