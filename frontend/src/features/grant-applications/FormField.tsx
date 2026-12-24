import type { ChangeEventHandler, HTMLInputAutoCompleteAttribute } from 'react'

interface FormFieldProps {
  name: string
  label: string
  hint?: string
  error?: string
  value: string
  onChange: ChangeEventHandler<HTMLInputElement | HTMLTextAreaElement>
  type?: 'text' | 'email'
  inputMode?: 'numeric'
  autoComplete?: HTMLInputAutoCompleteAttribute
  multiline?: boolean
}

/** A required field, with its label, hint and error connected to it for screen readers. */
export function FormField({
  name,
  label,
  hint,
  error,
  value,
  onChange,
  type = 'text',
  inputMode,
  autoComplete,
  multiline = false,
}: FormFieldProps) {
  const hintId = `${name}-hint`
  const errorId = `${name}-error`
  const describedBy = [hint && hintId, error && errorId].filter(Boolean)
  const control = {
    id: name,
    name,
    value,
    onChange,
    required: true,
    'aria-invalid': error !== undefined,
    'aria-describedby': describedBy.join(' ') || undefined,
  }

  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {hint && (
        <p id={hintId} className="hint">
          {hint}
        </p>
      )}
      {multiline ? (
        <textarea rows={5} {...control} />
      ) : (
        <input
          type={type}
          inputMode={inputMode}
          autoComplete={autoComplete}
          {...control}
        />
      )}
      {error && (
        <p id={errorId} className="error">
          {error}
        </p>
      )}
    </div>
  )
}
