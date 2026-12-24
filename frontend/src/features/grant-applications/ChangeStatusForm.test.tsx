import { screen } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  caseInReview,
  problem,
  receivedCase,
  serveCase,
} from '../../test/caseServer.ts'
import { renderRoute } from '../../test/renderRoute.tsx'
import { server } from '../../test/server.ts'

const STATUS_URL = '/api/grant-applications/case-1/status'

let user: UserEvent

beforeEach(() => {
  user = userEvent.setup()
})

const radio = (name: string) => screen.getByRole('radio', { name })
const reason = () => screen.getByLabelText('Begrunnelse')
const submit = () =>
  user.click(screen.getByRole('button', { name: 'Endre status' }))

async function openCase() {
  renderRoute('/saker/case-1')
  await screen.findByRole('heading', { name: 'Endre status' })
}

describe('changing status', () => {
  it('offers only the statuses the API allows', async () => {
    serveCase(caseInReview)

    await openCase()

    expect(screen.getAllByRole('radio')).toEqual([
      radio('Innvilget'),
      radio('Avslått'),
    ])
    expect(
      screen.getByRole('group', { name: 'Ny status' }),
    ).toHaveAccessibleDescription('Et vedtak kan ikke endres etterpå.')
  })

  it('takes a case from received to approved, with the ETag of each version', async () => {
    // Given
    const { statusRequests } = serveCase(receivedCase)
    await openCase()

    // When
    await user.click(radio('Under behandling'))
    await user.type(reason(), 'Tildelt saksbehandler')
    await submit()

    // Then
    expect(
      await screen.findByText('Statusen er endret til «Under behandling».'),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('radio', { name: 'Innvilget' }),
    ).not.toBeChecked()
    expect(reason()).toHaveValue('')

    // When
    await user.click(radio('Innvilget'))
    await user.type(reason(), 'Oppfyller kriteriene')
    await submit()

    // Then
    expect(
      await screen.findByText(/Saken er ferdig behandlet/),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Statusen er endret til «Innvilget».'),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Endre status' })).toHaveFocus()
    expect(screen.queryByRole('radio')).toBeNull()
    expect(
      screen.getByText('Fra Under behandling til Innvilget'),
    ).toBeInTheDocument()
    expect(statusRequests).toEqual([
      {
        ifMatch: '"0"',
        body: { status: 'IN_REVIEW', reason: 'Tildelt saksbehandler' },
      },
      {
        ifMatch: '"1"',
        body: { status: 'APPROVED', reason: 'Oppfyller kriteriene' },
      },
    ])
  })

  it('requires a status and a reason', async () => {
    // Given
    const { statusRequests } = serveCase(caseInReview)
    await openCase()

    // When
    await submit()

    // Then
    expect(screen.getByText('Velg en ny status.')).toBeInTheDocument()
    expect(radio('Innvilget')).toHaveFocus()
    expect(reason()).toHaveAccessibleDescription(/Skriv en begrunnelse/)

    // When
    await user.click(radio('Innvilget'))
    await submit()

    // Then
    expect(reason()).toHaveFocus()
    expect(statusRequests).toEqual([])
  })

  it('shows the updated case when a colleague changed it first, and can then be sent again', async () => {
    // Given
    const { changeStatusAsColleague, statusRequests } = serveCase(receivedCase)
    await openCase()
    await user.click(radio('Under behandling'))
    await user.type(reason(), 'Min begrunnelse')
    changeStatusAsColleague('IN_REVIEW', 'Tatt av en kollega')

    // When
    await submit()

    // Then
    expect(
      await screen.findByText(
        'Noen andre har endret saken. Du ser nå den oppdaterte saken.',
      ),
    ).toBeInTheDocument()
    expect(await screen.findByText('Tatt av en kollega')).toBeInTheDocument()
    expect(reason()).toHaveValue('Min begrunnelse')
    expect(radio('Innvilget')).not.toBeChecked()
    expect(radio('Avslått')).not.toBeChecked()

    // When the old choice is sent again, it must not count
    await submit()

    // Then
    expect(screen.getByText('Velg en ny status.')).toBeInTheDocument()
    expect(statusRequests).toHaveLength(1)

    // When
    await user.click(radio('Avslått'))
    await submit()

    // Then
    expect(
      await screen.findByText('Statusen er endret til «Avslått».'),
    ).toBeInTheDocument()
    expect(statusRequests.map(({ ifMatch }) => ifMatch)).toEqual(['"0"', '"1"'])
  })

  it('still explains the conflict when the colleague decided the case', async () => {
    // Given
    const { changeStatusAsColleague } = serveCase(caseInReview)
    await openCase()
    await user.click(radio('Innvilget'))
    await user.type(reason(), 'Oppfyller kriteriene')
    changeStatusAsColleague('REJECTED', 'Mangler budsjett')

    // When
    await submit()

    // Then
    expect(
      await screen.findByText(/ferdig behandlet med statusen «Avslått»/),
    ).toBeInTheDocument()
    expect(screen.getByText(/Noen andre har endret saken/)).toBeInTheDocument()
  })

  it.each([
    [409, /Saken kan ikke få denne statusen nå/],
    [500, /vi kan ikke bekrefte at statusen er endret/],
  ])('explains a %i and keeps the reason', async (status, message) => {
    // Given
    serveCase(caseInReview)
    server.use(http.post(STATUS_URL, () => problem(status)))
    await openCase()

    // When
    await user.click(radio('Innvilget'))
    await user.type(reason(), 'Oppfyller kriteriene')
    await submit()

    // Then
    expect(await screen.findByText(message)).toHaveRole('alert')
    expect(reason()).toHaveValue('Oppfyller kriteriene')
  })

  it('keeps the reason when the updated case cannot be fetched', async () => {
    // Given
    serveCase(caseInReview)
    await openCase()
    await user.click(radio('Innvilget'))
    await user.type(reason(), 'Oppfyller kriteriene')
    server.use(
      http.post(STATUS_URL, () => problem(500)),
      http.get('/api/grant-applications/case-1', () => problem(500)),
    )

    // When
    await submit()

    // Then
    expect(
      await screen.findByText(/Vi klarte ikke å oppdatere saken/),
    ).toBeInTheDocument()
    expect(reason()).toHaveValue('Oppfyller kriteriene')
  })
})
