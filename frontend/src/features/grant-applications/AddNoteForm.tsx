import { type SubmitEvent, useState } from 'react'
import { FormField } from './FormField.tsx'
import { isValidText, MAX_TEXT_LENGTH } from './freeText.ts'
import { useAddNoteMutation } from './grantApplicationsApi.ts'

export function AddNoteForm({ id }: { id: string }) {
  const [text, setText] = useState('')
  const [fieldError, setFieldError] = useState<string>()
  const [formError, setFormError] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [addNote, { isLoading }] = useAddNoteMutation()

  function rejectText(form: HTMLFormElement) {
    setFieldError(`Skriv et notat med høyst ${MAX_TEXT_LENGTH} tegn.`)
    form.querySelector('textarea')?.focus()
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isLoading) {
      return
    }
    const form = event.currentTarget
    setConfirmation('')
    setFormError('')
    setFieldError(undefined)
    if (!isValidText(text)) {
      rejectText(form)
      return
    }

    const { error } = await addNote({ id, text: text.trim() })
    if (!error) {
      setText('')
      setConfirmation('Notatet er lagret.')
    } else if ('fieldErrors' in error && error.fieldErrors.text) {
      rejectText(form)
    } else {
      setFormError(
        'Noe gikk galt, og vi kan ikke bekrefte at notatet er lagret. Prøv igjen senere.',
      )
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <FormField
        name="note"
        label="Nytt notat"
        value={text}
        error={fieldError}
        onChange={({ target }) => setText(target.value)}
        multiline
      />
      <p role="status">{confirmation}</p>
      <div role="alert" className="error">
        {formError}
      </div>
      <button type="submit" aria-disabled={isLoading}>
        {isLoading ? 'Lagrer …' : 'Lagre notat'}
      </button>
    </form>
  )
}
