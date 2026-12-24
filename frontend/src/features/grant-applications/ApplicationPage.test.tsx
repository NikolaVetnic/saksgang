import { screen } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { renderRoute } from '../../test/renderRoute.tsx'
import { server } from '../../test/server.ts'

const ID = '0199f3a2-5c1e-7b3d-9a4f-2e8c6d1b0a77'
const URL = '/api/grant-applications'

const field = {
  organizationNumber: () => screen.getByLabelText('Organisasjonsnummer'),
  applicantName: () => screen.getByLabelText('Navnet ditt'),
  applicantEmail: () => screen.getByLabelText('E-post'),
  amount: () => screen.getByLabelText('Beløp'),
  purpose: () => screen.getByLabelText('Formål'),
}
const submitButton = () => screen.getByRole('button', { name: 'Send søknad' })

let user: UserEvent
let requests: unknown[]

beforeEach(() => {
  user = userEvent.setup()
  requests = []
})

function acceptApplications() {
  server.use(
    http.post(URL, async ({ request }) => {
      const body = (await request.json()) as object
      requests.push(body)
      await delay(20)
      return HttpResponse.json(
        {
          ...body,
          id: ID,
          organizationName: 'REGISTERENHETEN I BRØNNØYSUND',
          status: 'RECEIVED',
        },
        { status: 201, headers: { ETag: '"0"' } },
      )
    }),
  )
}

function rejectApplications(status: number, body: object = {}) {
  server.use(
    http.post(URL, async ({ request }) => {
      requests.push(await request.json())
      return HttpResponse.json(
        { status, ...body },
        { status, headers: { 'Content-Type': 'application/problem+json' } },
      )
    }),
  )
}

async function fillIn() {
  await user.type(field.organizationNumber(), '974 760 673')
  await user.type(field.applicantName(), 'Ola Nordmann')
  await user.type(field.applicantEmail(), 'ola.nordmann@example.com')
  await user.type(field.amount(), '25 000')
  await user.type(field.purpose(), 'Nye drakter til barnelaget')
}

describe('application form', () => {
  it('can be reached from the home page', async () => {
    renderRoute('/')

    await user.click(screen.getByRole('link', { name: 'Søk om tilskudd' }))

    expect(
      screen.getByRole('heading', { name: 'Søk om tilskudd' }),
    ).toBeInTheDocument()
  })

  it('can be filled in and submitted with the keyboard only', async () => {
    // Given
    acceptApplications()
    renderRoute('/soknad')

    // When
    await user.tab()
    await user.tab()
    expect(screen.getByRole('link', { name: 'Saksgang' })).toHaveFocus()
    await user.tab()
    expect(field.organizationNumber()).toHaveFocus()
    await user.keyboard('974760673')
    await user.tab()
    expect(field.applicantName()).toHaveFocus()
    await user.keyboard('Ola Nordmann')
    await user.tab()
    expect(field.applicantEmail()).toHaveFocus()
    await user.keyboard('ola.nordmann@example.com')
    await user.tab()
    expect(field.amount()).toHaveFocus()
    await user.keyboard('25000')
    await user.tab()
    expect(field.purpose()).toHaveFocus()
    await user.keyboard('Nye drakter til barnelaget')
    await user.tab()
    expect(submitButton()).toHaveFocus()
    await user.keyboard('{Enter}')

    // Then
    expect(
      await screen.findByRole('heading', { name: 'Søknaden er sendt' }),
    ).toHaveFocus()
  })

  it('shows a receipt with the organization name from the register', async () => {
    // Given
    acceptApplications()
    renderRoute('/soknad')

    // When
    await fillIn()
    await user.click(submitButton())

    // Then
    expect(
      await screen.findByText('REGISTERENHETEN I BRØNNØYSUND'),
    ).toBeInTheDocument()
    expect(screen.getByText('25 000 kroner')).toBeInTheDocument()
    expect(screen.getByText(ID)).toBeInTheDocument()
    expect(requests).toEqual([
      {
        organizationNumber: '974760673',
        applicantName: 'Ola Nordmann',
        applicantEmail: 'ola.nordmann@example.com',
        amount: 25_000,
        purpose: 'Nye drakter til barnelaget',
      },
    ])
  })

  it('sends the application only once when the button is double-clicked', async () => {
    // Given
    acceptApplications()
    renderRoute('/soknad')

    // When
    await fillIn()
    await user.dblClick(submitButton())

    // Then
    await screen.findByRole('heading', { name: 'Søknaden er sendt' })
    expect(requests).toHaveLength(1)
  })

  it('shows errors by the fields and focuses the first, without calling the API', async () => {
    // Given
    renderRoute('/soknad')
    await user.type(field.organizationNumber(), '974760673')

    // When
    await user.click(submitButton())

    // Then
    expect(field.organizationNumber()).toBeValid()
    expect(field.applicantName()).toHaveFocus()
    expect(field.applicantName()).toHaveAccessibleDescription(
      'Skriv inn navnet ditt med høyst 255 tegn.',
    )
    expect(field.applicantEmail()).toHaveAccessibleDescription(
      'Skriv inn en gyldig e-postadresse.',
    )
    expect(field.amount()).toHaveAccessibleDescription(
      /Skriv inn et beløp i hele kroner, større enn 0\./,
    )
    expect(field.purpose()).toHaveAccessibleDescription(
      /Beskriv formålet med høyst 2000 tegn\./,
    )
  })

  it('shows field errors from the server in Norwegian by the right field', async () => {
    // Given
    rejectApplications(400, {
      errors: { applicantEmail: ['must be a well-formed email address'] },
    })
    renderRoute('/soknad')

    // When
    await fillIn()
    await user.click(submitButton())

    // Then
    expect(
      await screen.findByText('Skriv inn en gyldig e-postadresse.'),
    ).toBeInTheDocument()
    expect(field.applicantEmail()).toBeInvalid()
    expect(field.applicantEmail()).toHaveFocus()
    expect(field.amount()).toHaveValue('25 000')
  })

  it('explains by the organization number that the organization cannot apply', async () => {
    // Given
    rejectApplications(422, { title: 'Organization cannot apply' })
    renderRoute('/soknad')

    // When
    await fillIn()
    await user.click(submitButton())

    // Then
    await screen.findByText(/finnes ikke i Enhetsregisteret/)
    expect(field.organizationNumber()).toHaveFocus()
    expect(field.organizationNumber()).toHaveAccessibleDescription(
      /Organisasjonen finnes ikke i Enhetsregisteret, eller den er slettet\./,
    )
  })

  it.each([
    [503, /Enhetsregisteret svarer ikke/],
    [500, /Noe gikk galt/],
  ])(
    'explains a %i and keeps what was filled in, so it can be sent again',
    async (status, message) => {
      // Given
      rejectApplications(status)
      renderRoute('/soknad')
      await fillIn()
      await user.click(submitButton())
      expect(await screen.findByText(message)).toHaveRole('alert')
      expect(field.purpose()).toHaveValue('Nye drakter til barnelaget')

      // When
      acceptApplications()
      await user.click(submitButton())

      // Then
      expect(
        await screen.findByRole('heading', { name: 'Søknaden er sendt' }),
      ).toBeInTheDocument()
      expect(requests).toHaveLength(2)
    },
  )
})
