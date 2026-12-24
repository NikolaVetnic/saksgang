import { screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { caseInReview, problem, serveCase } from '../../test/caseServer.ts'
import { renderRoute } from '../../test/renderRoute.tsx'
import { server } from '../../test/server.ts'

let user: UserEvent

beforeEach(async () => {
  user = userEvent.setup()
  serveCase(caseInReview)
  renderRoute('/saker/case-1')
  await screen.findByRole('heading', { name: 'Notater' })
})

const note = () => screen.getByLabelText('Nytt notat')
const submit = () =>
  user.click(screen.getByRole('button', { name: 'Lagre notat' }))

describe('adding a note', () => {
  it('shows the note in the list and empties the field', async () => {
    // Given
    await user.type(screen.getByLabelText('Begrunnelse'), 'Halvferdig')

    // When
    await user.type(note(), 'Ringte søker')
    await submit()

    // Then
    const notes = within(screen.getByRole('region', { name: 'Notater' }))
    expect(
      await notes.findByText('Ringte søker', { selector: 'li p' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Notatet er lagret.')).toBeInTheDocument()
    expect(note()).toHaveValue('')
    expect(screen.getByLabelText('Begrunnelse')).toHaveValue('Halvferdig')
  })

  it('requires a text', async () => {
    await user.type(note(), '   ')
    await submit()

    expect(note()).toHaveAccessibleDescription(
      'Skriv et notat med høyst 2000 tegn.',
    )
    expect(note()).toHaveFocus()
  })

  it('keeps the text when it cannot be saved', async () => {
    // Given
    server.use(
      http.post('/api/grant-applications/case-1/notes', () => problem(500)),
    )

    // When
    await user.type(note(), 'Ringte søker')
    await submit()

    // Then
    expect(
      await screen.findByText(/vi kan ikke bekrefte at notatet er lagret/),
    ).toHaveRole('alert')
    expect(note()).toHaveValue('Ringte søker')
  })
})
