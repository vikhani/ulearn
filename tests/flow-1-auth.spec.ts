import { expect, test } from '@playwright/test'
import { bootstrapCredentials } from './support/credentials'

const { username, password } = bootstrapCredentials()

test.describe('FLOW-1: sign in / sign out', () => {
  test('guards a protected route, signs in, survives a reload, and signs out', async ({
    page,
  }) => {
    await page.goto('/courses')
    await expect(page).toHaveURL(/\/login$/)

    await page.getByLabel('Username').fill(username)
    await page.getByLabel('Password').fill(password)
    await page.getByRole('button', { name: 'Sign in' }).click()

    await expect(page).toHaveURL(/\/courses$/)
    await expect(
      page.getByRole('heading', { name: 'Courses', exact: true }),
    ).toBeVisible()

    await page.reload()
    await expect(
      page.getByRole('heading', { name: 'Courses', exact: true }),
    ).toBeVisible()

    await page.getByRole('button', { name: username }).click()
    await page.getByRole('menuitem', { name: 'Log out' }).click()
    await expect(page).toHaveURL(/\/login$/)

    await page.goto('/plans')
    await expect(page).toHaveURL(/\/login$/)
  })

  test('rejects a wrong password with an inline error', async ({ page }) => {
    await page.goto('/login')

    await page.getByLabel('Username').fill(username)
    await page.getByLabel('Password').fill(`${password}-wrong`)
    await page.getByRole('button', { name: 'Sign in' }).click()

    await expect(page.getByRole('alert')).toHaveText(
      'Invalid username or password',
    )
    await expect(page).toHaveURL(/\/login$/)
  })
})
