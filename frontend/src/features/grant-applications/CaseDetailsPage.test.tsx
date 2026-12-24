import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'
import { caseInReview, problem, serveCase } from '../../test/caseServer.ts'
import { renderRoute } from '../../test/renderRoute.tsx'
import { server } from '../../test/server.ts'

describe('case details', () => {
  it('shows the application with its history and notes', async () => {
    // Given
    serveCase({
      ...caseInReview,
      notes: [
        {
          id: 'note-1',
          text: 'Ringte søker',
          createdAt: '2026-10-20T12:00:00Z',
        },
      ],
    })

    // When
    renderRoute('/saker/case-1')

    // Then
    expect(screen.getByText('Laster saken …')).toBeInTheDocument()
    expect(
      await screen.findByRole('heading', { name: 'Fjellheim Idrettslag' }),
    ).toBeInTheDocument()
    expect(screen.getByText('974760673')).toBeInTheDocument()
    expect(screen.getByText('Ola Nordmann')).toBeInTheDocument()
    expect(screen.getByText('ola.nordmann@example.com')).toBeInTheDocument()
    expect(screen.getByText('25 000 kroner')).toBeInTheDocument()
    expect(screen.getByText('Nye drakter til barnelaget')).toBeInTheDocument()

    const history = within(
      screen.getByRole('region', { name: 'Statushistorikk' }),
    )
    expect(
      history.getByText('Fra Mottatt til Under behandling'),
    ).toBeInTheDocument()
    expect(history.getByText('Tildelt saksbehandler')).toBeInTheDocument()
    expect(history.getByText('20.10.2026, 11:15')).toBeInTheDocument()

    const notes = within(screen.getByRole('region', { name: 'Notater' }))
    expect(notes.getByText('Ringte søker')).toBeInTheDocument()
  })

  it.each([
    [404, 'an unknown id'],
    [400, 'an id that is not a UUID'],
  ])('answers a %i, from %s, with a page for missing cases', async (status) => {
    server.use(
      http.get('/api/grant-applications/finnes-ikke', () => problem(status)),
    )

    renderRoute('/saker/finnes-ikke')

    expect(
      await screen.findByRole('heading', { name: 'Fant ikke saken' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Til sakslisten' }),
    ).toHaveAttribute('href', '/saker')
  })

  it('can try again after an error', async () => {
    // Given
    server.use(http.get('/api/grant-applications/case-1', () => problem(500)))
    renderRoute('/saker/case-1')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Vi klarte ikke å hente saken.',
    )

    // When
    serveCase(caseInReview)
    await userEvent.click(screen.getByRole('button', { name: 'Prøv igjen' }))

    // Then
    expect(
      await screen.findByRole('heading', { name: 'Fjellheim Idrettslag' }),
    ).toBeInTheDocument()
  })
})
