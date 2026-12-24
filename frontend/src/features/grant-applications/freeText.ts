// Same limit as ChangeStatusRequest and AddNoteRequest in case-api
export const MAX_TEXT_LENGTH = 2000

export function isValidText(value: string): boolean {
  const { length } = value.trim()
  return length > 0 && length <= MAX_TEXT_LENGTH
}
