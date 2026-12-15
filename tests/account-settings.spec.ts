import { expect, test, type APIRequestContext } from '@playwright/test'
import { apiBaseUrl } from './support/api'
import { bootstrapCredentials } from './support/credentials'
import { signIn } from './support/session'

const { username, password } = bootstrapCredentials()
const changedPassword = `${password}-next`

function basicAuth(passwordToUse: string) {
  return {
    Authorization: `Basic ${Buffer.from(`${username}:${passwordToUse}`).toString('base64')}`,
  }
}

async function authenticatesWithSeededPassword(request: APIRequestContext) {
  const response = await request.get(`${apiBaseUrl()}/api/account`, {
    headers: basicAuth(password),
  })
  return response.ok()
}

/**
 * Restores the bootstrap credential and display name to their seeded values. Because the credential
 * is seeded only once (ADR-0011), a password changed here would otherwise persist, breaking every
 * later spec's sign-in and any retry of this one.
 */
async function restoreBootstrapAccount(request: APIRequestContext) {
  const currentPassword = (await authenticatesWithSeededPassword(request))
    ? password
    : changedPassword

  if (currentPassword !== password) {
    const response = await request.put(`${apiBaseUrl()}/api/account/password`, {
      headers: { ...basicAuth(currentPassword), 'Content-Type': 'application/json' },
      data: { currentPassword, newPassword: password },
    })
    if (!response.ok()) {
      throw new Error(
        `Could not restore the bootstrap password (${response.status()})`,
      )
    }
  }

  const cleared = await request.patch(`${apiBaseUrl()}/api/account`, {
    headers: { ...basicAuth(password), 'Content-Type': 'application/json' },
    data: { displayName: null },
  })
  if (!cleared.ok()) {
    throw new Error(`Could not reset the display name (${cleared.status()})`)
  }
}

test.describe('Account settings', () => {
  test.beforeEach(async ({ request }) => {
    await restoreBootstrapAccount(request)
  })

  test.afterAll(async ({ request }) => {
    await restoreBootstrapAccount(request)
  })

  test('updates the display name and changes the password', async ({ page }) => {
    await signIn(page)
    await page.goto('/settings/account')

    await expect(
      page.getByRole('heading', { name: 'Account settings', exact: true }),
    ).toBeVisible()
    await expect(page.getByLabel('Username')).toHaveValue(username)
    await expect(page.getByLabel('Username')).toHaveAttribute('readonly', '')

    const displayName = page.getByLabel('Display name')
    await displayName.fill('Alice Learner')
    await page.getByRole('button', { name: 'Save profile' }).click()
    await expect(page.getByText('Profile saved')).toBeVisible()

    await page.reload()
    await expect(page.getByLabel('Display name')).toHaveValue('Alice Learner')

    await page.getByLabel('Current password').fill(password)
    await page.getByLabel('New password', { exact: true }).fill(changedPassword)
    await page.getByLabel('Confirm new password').fill(changedPassword)
    await page.getByRole('button', { name: 'Change password' }).click()
    await expect(page.getByText('Password changed')).toBeVisible()

    await page.getByRole('button', { name: 'Log out' }).click()
    await expect(page).toHaveURL(/\/login$/)

    await page.getByLabel('Username').fill(username)
    await page.getByLabel('Password').fill(password)
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('alert')).toHaveText(
      'Invalid username or password',
    )

    await page.getByLabel('Password').fill(changedPassword)
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page).toHaveURL(/\/courses$/)
  })
})
