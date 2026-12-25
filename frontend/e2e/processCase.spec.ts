import { expect, test } from '@playwright/test'
import { changeStatus, createCase, detail } from './grantApplications.ts'

test('a case officer takes a case from received to approved', async ({
  page,
  request,
}) => {
  const id = await createCase(request)
  await page.goto(`/saker/${id}`)

  await changeStatus(page, 'Under behandling', 'Tildelt saksbehandler')
  await expect(
    page.getByText('Statusen er endret til «Under behandling».'),
  ).toBeVisible()

  await page.getByLabel('Nytt notat').fill('Ringte søker om budsjettet.')
  await page.getByRole('button', { name: 'Lagre notat' }).click()
  await expect(page.getByText('Notatet er lagret.')).toBeVisible()

  await changeStatus(page, 'Innvilget', 'Oppfyller kriteriene')
  await expect(
    page.getByText('Statusen er endret til «Innvilget».'),
  ).toBeVisible()

  // Everything is read back from the database
  await page.reload()
  await expect(detail(page, 'Status')).toHaveText('Innvilget')
  await expect(page.getByText('Saken er ferdig behandlet')).toBeVisible()
  const history = page
    .getByRole('region', { name: 'Statushistorikk' })
    .getByRole('listitem')
  await expect(history).toHaveCount(2)
  await expect(history.nth(0)).toContainText('Tildelt saksbehandler')
  await expect(history.nth(1)).toContainText('Oppfyller kriteriene')
  await expect(
    page.getByRole('region', { name: 'Notater' }).getByRole('listitem'),
  ).toContainText(['Ringte søker om budsjettet.'])
})

test('a case officer cannot overwrite a change made in another tab', async ({
  context,
  request,
}) => {
  const id = await createCase(request)
  const first = await context.newPage()
  const second = await context.newPage()
  for (const tab of [first, second]) {
    await tab.goto(`/saker/${id}`)
    await expect(detail(tab, 'Status')).toHaveText('Mottatt')
  }

  await changeStatus(first, 'Under behandling', 'Tatt av kollega')
  await expect(detail(first, 'Status')).toHaveText('Under behandling')

  const response = second.waitForResponse(
    `**/api/grant-applications/${id}/status`,
  )
  await changeStatus(second, 'Under behandling', 'Tatt av meg')

  expect((await response).status()).toBe(412)
  await expect(second.getByText('Noen andre har endret saken.')).toBeVisible()
  await expect(detail(second, 'Status')).toHaveText('Under behandling')
  const history = second
    .getByRole('region', { name: 'Statushistorikk' })
    .getByRole('listitem')
  await expect(history).toHaveCount(1)
  await expect(history).toContainText('Tatt av kollega')
})
