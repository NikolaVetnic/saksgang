import { type APIRequestContext, expect, type Page } from '@playwright/test'

/** Known to WireMock, under a name that the real register does not have. */
export const ORGANIZATION = {
  number: '974760673',
  name: 'TESTORGANISASJON FRA WIREMOCK',
}

/** Submits an application through the API, for tests that start with an existing case. */
export async function createCase(request: APIRequestContext): Promise<string> {
  const response = await request.post('/api/grant-applications', {
    data: {
      organizationNumber: ORGANIZATION.number,
      applicantName: 'Ola Nordmann',
      applicantEmail: 'ola.nordmann@example.com',
      amount: 25_000,
      purpose: 'Nye drakter til barnelaget',
    },
  })
  expect(response.status()).toBe(201)
  const { id } = (await response.json()) as { id: string }
  return id
}

export async function changeStatus(page: Page, status: string, reason: string) {
  await page.getByRole('radio', { name: status }).check()
  await page.getByLabel('Begrunnelse').fill(reason)
  await page.getByRole('button', { name: 'Endre status' }).click()
}

/** The value next to a term in the case details. */
export function detail(page: Page, term: string) {
  return page
    .getByRole('term')
    .filter({ hasText: new RegExp(`^${term}$`) })
    .locator('xpath=following-sibling::dd[1]')
}
