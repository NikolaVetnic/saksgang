import { screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { renderRoute } from '../../test/renderRoute.tsx'
import { server } from '../../test/server.ts'
import type {
  GrantApplicationStatus,
  GrantApplicationSummary,
} from './types.ts'

const URL_PATH = '/api/grant-applications'

let user: UserEvent

beforeEach(() => {
  user = userEvent.setup()
})

function grantCase(
  number: number,
  status: GrantApplicationStatus,
): GrantApplicationSummary {
  return {
    id: `case-${number}`,
    organizationNumber: '974760673',
    organizationName: `Idrettslag ${number}`,
    applicantName: 'Ola Nordmann',
    amount: 25_000,
    status,
    createdAt: '2026-10-19T08:30:00Z',
  }
}

/** Filters and pages like case-api. */
function serveCases(cases: GrantApplicationSummary[]) {
  server.use(
    http.get(URL_PATH, ({ request }) => {
      const params = new URL(request.url).searchParams
      const status = params.get('status')
      const number = Number(params.get('page'))
      const size = Number(params.get('size'))
      const matching = cases.filter((c) => !status || c.status === status)
      return HttpResponse.json({
        content: matching.slice(number * size, (number + 1) * size),
        page: {
          number,
          size,
          totalElements: matching.length,
          totalPages: Math.ceil(matching.length / size),
        },
      })
    }),
  )
}

// 43 cases: 1–22 are received and 23–43 are in review
const manyCases = Array.from({ length: 43 }, (_, index) =>
  grantCase(index + 1, index < 22 ? 'RECEIVED' : 'IN_REVIEW'),
)

const link = (name: string) => screen.getByRole('link', { name })

describe('case list', () => {
  it('can be reached from the home page', async () => {
    serveCases([])
    const { router } = renderRoute('/')

    await user.click(link('Behandle saker'))

    expect(screen.getByRole('heading', { name: 'Saker' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/saker')
  })

  it('shows organization, amount, status and date, with a link to the case', async () => {
    // Given
    serveCases([grantCase(1, 'IN_REVIEW')])

    // When
    renderRoute('/saker')

    // Then
    expect(screen.getByText('Laster saker …')).toBeInTheDocument()
    expect(await screen.findByText('Viser 1 sak')).toBeInTheDocument()
    expect(
      screen.getByRole('region', { name: 'Tabell med saker' }),
    ).toHaveAttribute('tabindex', '0')
    const row = screen.getAllByRole('row')[1]
    expect(
      within(row).getByRole('link', { name: 'Idrettslag 1' }),
    ).toHaveAttribute('href', '/saker/case-1')
    expect(
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['25\u00a0000', 'Under behandling', '19.10.2026'])
  })

  it('filters on status from the first page, and the back button undoes it', async () => {
    // Given
    serveCases(manyCases)
    const { router } = renderRoute('/saker?side=2')
    await screen.findByText('Viser 21–40 av 43 saker')
    expect(link('Alle')).toHaveAttribute('aria-current', 'true')

    // When
    await user.click(link('Under behandling'))

    // Then
    expect(
      await screen.findByText('Viser 1–20 av 21 saker'),
    ).toBeInTheDocument()
    expect(router.state.location.search).toBe('?status=under-behandling')
    expect(link('Under behandling')).toHaveAttribute('aria-current', 'true')
    expect(link('Alle')).not.toHaveAttribute('aria-current')
    expect(screen.queryByText('Mottatt', { selector: 'td' })).toBeNull()

    // When
    await router.navigate(-1)

    // Then
    expect(
      await screen.findByText('Viser 21–40 av 43 saker'),
    ).toBeInTheDocument()
  })

  it('pages through the cases and keeps the filter', async () => {
    // Given
    serveCases(manyCases)
    const { router } = renderRoute('/saker?status=under-behandling')
    await screen.findByText('Viser 1–20 av 21 saker')
    expect(screen.queryByRole('link', { name: 'Forrige' })).toBeNull()

    // When
    await user.click(link('Neste'))

    // Then
    expect(
      await screen.findByText('Viser 21–21 av 21 saker'),
    ).toBeInTheDocument()
    expect(link('Idrettslag 43')).toBeInTheDocument()
    expect(router.state.location.search).toBe('?status=under-behandling&side=2')
    expect(screen.queryByRole('link', { name: 'Neste' })).toBeNull()
    expect(screen.getByRole('heading', { name: 'Saker' })).toHaveFocus()

    // When
    await user.click(link('Forrige'))

    // Then
    expect(
      await screen.findByText('Viser 1–20 av 21 saker'),
    ).toBeInTheDocument()
  })

  it.each([
    ['/saker', 'Det er ingen saker ennå.'],
    ['/saker?status=avslatt', 'Ingen saker har statusen «Avslått».'],
  ])('explains that %s is empty', async (path, message) => {
    serveCases([])

    renderRoute(path)

    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('leads back to the first page from a page that does not exist', async () => {
    // Given
    serveCases(manyCases)
    renderRoute('/saker?side=9')
    await screen.findByText('Denne siden finnes ikke.')

    // When
    await user.click(link('Gå til første side'))

    // Then
    expect(
      await screen.findByText('Viser 1–20 av 43 saker'),
    ).toBeInTheDocument()
  })

  it('can try again after an error', async () => {
    // Given
    server.use(
      http.get(URL_PATH, () => HttpResponse.json(null, { status: 500 })),
    )
    renderRoute('/saker')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Vi klarte ikke å hente sakene.',
    )

    // When
    serveCases([grantCase(1, 'RECEIVED')])
    await user.click(screen.getByRole('button', { name: 'Prøv igjen' }))

    // Then
    expect(await screen.findByText('Viser 1 sak')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('fetches again when it is opened again', async () => {
    // Given
    serveCases([])
    renderRoute('/saker')
    await screen.findByText('Det er ingen saker ennå.')

    // When
    await user.click(link('Saksgang'))
    serveCases([grantCase(1, 'RECEIVED')])
    await user.click(link('Behandle saker'))

    // Then
    expect(await screen.findByText('Viser 1 sak')).toBeInTheDocument()
  })
})
