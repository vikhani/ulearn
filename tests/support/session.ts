import { expect, type Page } from '@playwright/test'
import { bootstrapCredentials } from './credentials'

/** Signs the bootstrap owner in and waits for the courses list. */
export async function signIn(page: Page) {
  const { username, password } = bootstrapCredentials()

  await page.goto('/login')
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()

  await expect(page).toHaveURL(/\/courses$/)
}
