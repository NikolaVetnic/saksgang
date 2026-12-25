import { expect, test } from '@playwright/test'
import { detail, ORGANIZATION } from './grantApplications.ts'

test('an applicant submits an application, and it reaches the case officers', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Søk om tilskudd' }).click()
  await page.getByLabel('Organisasjonsnummer').fill('974 760 673')
  await page.getByLabel('Navnet ditt').fill('Ola Nordmann')
  await page.getByLabel('E-post').fill('ola.nordmann@example.com')
  await page.getByLabel('Beløp').fill('25 000')
  await page.getByLabel('Formål').fill('Nye drakter til barnelaget')
  await page.getByRole('button', { name: 'Send søknad' }).click()

  await expect(
    page.getByRole('heading', { name: 'Søknaden er sendt' }),
  ).toBeVisible()
  await expect(detail(page, 'Organisasjon')).toHaveText(ORGANIZATION.name)
  const id = await detail(page, 'Saksnummer').innerText()

  await page.goto('/saker?status=mottatt')
  const row = page
    .getByRole('row')
    .filter({ has: page.locator(`a[href="/saker/${id}"]`) })
  await expect(row).toContainText('Mottatt')
  await row.getByRole('link', { name: ORGANIZATION.name }).click()

  await expect(detail(page, 'Søker')).toHaveText('Ola Nordmann')
  await expect(detail(page, 'Formål')).toHaveText('Nye drakter til barnelaget')
})
