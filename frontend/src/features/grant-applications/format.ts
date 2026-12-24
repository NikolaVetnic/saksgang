const number = new Intl.NumberFormat('nb-NO')

const date = new Intl.DateTimeFormat('nb-NO', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  // The API sends UTC, and a case belongs to the Norwegian date wherever the browser is
  timeZone: 'Europe/Oslo',
})

export function formatNumber(value: number): string {
  return number.format(value)
}

export function formatDate(instant: string): string {
  return date.format(new Date(instant))
}
