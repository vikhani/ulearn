import { expect, test, type APIRequestContext } from '@playwright/test'
import { apiBaseUrl, ownerAuthHeaders } from './support/api'
import { signIn } from './support/session'

const DEFAULTS = { theme: 'LIGHT', defaultCourseVisibility: 'PRIVATE' }

/** Restores the bootstrap owner's preferences so the single-user stack starts clean. */
async function resetPreferences(request: APIRequestContext) {
  const response = await request.put(`${apiBaseUrl()}/api/preferences`, {
    headers: { ...ownerAuthHeaders(), 'Content-Type': 'application/json' },
    data: DEFAULTS,
  })
  if (!response.ok()) {
    throw new Error(`Could not reset preferences (${response.status()})`)
  }
}

test.describe('Settings page', () => {
  test.beforeEach(async ({ request }) => {
    await resetPreferences(request)
  })

  test.afterAll(async ({ request }) => {
    await resetPreferences(request)
  })

  test('changes preferences, applies the theme, and persists after reload', async ({
    page,
  }) => {
    await signIn(page)
    await page.goto('/settings')

    await expect(
      page.getByRole('heading', { name: 'Settings', exact: true }),
    ).toBeVisible()

    await page.getByRole('radio', { name: 'Dark' }).check()
    await page.getByRole('radio', { name: 'Shared' }).check()
    await page.getByRole('button', { name: 'Save preferences' }).click()

    await expect(page.getByText('Settings saved')).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

    await page.reload()

    await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked()
    await expect(page.getByRole('radio', { name: 'Shared' })).toBeChecked()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  })
})
