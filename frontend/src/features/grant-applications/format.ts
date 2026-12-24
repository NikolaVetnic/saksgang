const number = new Intl.NumberFormat('nb-NO')

const DATE_OPTIONS = {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  // The API sends UTC, and a case belongs to the Norwegian date wherever the browser is
  timeZone: 'Europe/Oslo',
} as const

const date = new Intl.DateTimeFormat('nb-NO', DATE_OPTIONS)

const dateTime = new Intl.DateTimeFormat('nb-NO', {
  ...DATE_OPTIONS,
  hour: '2-digit',
  minute: '2-digit',
})

export function formatNumber(value: number): string {
  return number.format(value)
}

export function formatDate(instant: string): string {
  return date.format(new Date(instant))
}

export function formatDateTime(instant: string): string {
  return dateTime.format(new Date(instant))
}
