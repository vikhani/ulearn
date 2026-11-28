import { expect, test } from '@playwright/test'
import { bootstrapCredentials } from './support/credentials'

const { username, password } = bootstrapCredentials()

test('loads the app shell for a signed-in user', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/login$/)

  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()

  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Courses', exact: true }),
  ).toBeVisible()
})
