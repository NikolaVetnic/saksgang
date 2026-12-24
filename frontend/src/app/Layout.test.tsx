import { act, screen } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { caseInReview, serveCase, serveList } from '../test/caseServer.ts'
import { renderRoute } from '../test/renderRoute.tsx'

let user: UserEvent

beforeEach(() => {
  user = userEvent.setup()
})

const link = (name: string) => screen.getByRole('link', { name })
const heading = (name: string) => screen.getByRole('heading', { name })

describe('layout', () => {
  it('lets keyboard users skip to the main content', async () => {
    // Given
    const { router } = renderRoute('/')

    // When
    await user.tab()
    expect(link('Hopp til hovedinnholdet')).toHaveFocus()
    await user.keyboard('{Enter}')

    // Then
    expect(screen.getByRole('main')).toHaveFocus()
    expect(router.state.location.hash).toBe('')
    await user.tab()
    expect(link('Søk om tilskudd')).toHaveFocus()
  })

  it('leaves the focus alone when the first page loads', () => {
    renderRoute('/')

    expect(document.body).toHaveFocus()
  })

  it('moves the focus to the heading of a new page, also when going back', async () => {
    // Given
    const { router } = renderRoute('/')

    // When
    await user.click(link('Søk om tilskudd'))

    // Then
    expect(heading('Søk om tilskudd')).toHaveFocus()

    // When
    await act(() => router.navigate(-1))

    // Then
    expect(heading('Saksgang')).toHaveFocus()
  })

  it('keeps the focus on the filter that was chosen', async () => {
    serveList([caseInReview])
    renderRoute('/saker')
    await screen.findByText('Viser 1 sak')

    await user.click(link('Under behandling'))

    expect(link('Under behandling')).toHaveFocus()
  })

  it.each([
    ['/', 'Saksgang'],
    ['/soknad', 'Søk om tilskudd – Saksgang'],
    ['/saker', 'Saker – Saksgang'],
    ['/finnes-ikke', 'Fant ikke siden – Saksgang'],
  ])('gives %s the title "%s"', async (path, title) => {
    serveList([])

    renderRoute(path)

    expect(document.title).toBe(title)
  })

  it('names the tab after the organization once the case is loaded', async () => {
    serveCase(caseInReview)

    renderRoute('/saker/case-1')

    await screen.findByRole('heading', { name: 'Fjellheim Idrettslag' })
    expect(document.title).toBe('Fjellheim Idrettslag – Saksgang')
  })
})
