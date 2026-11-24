import { expect, test } from '@playwright/test'
import { FIXTURE_PLAYLIST_URL, removeFixtureCourses } from './support/courses'
import { signIn } from './support/session'

test.describe('FLOW-2: add a course by URL', () => {
  test.beforeEach(async ({ request }) => {
    await removeFixtureCourses(request)
  })

  test('adds a playlist and opens the ordered course detail', async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })

    await signIn(page)
    await expect(page.getByText('No courses yet')).toBeVisible()

    await page.getByRole('button', { name: 'Add course' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Playlist URL').fill(FIXTURE_PLAYLIST_URL)
    await dialog.getByRole('button', { name: 'Add', exact: true }).click()

    await expect(page.getByText('Course added')).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Stub Study Playlist' }),
    ).toBeVisible()

    await page.getByRole('link', { name: /Stub Study Playlist/ }).click()

    await expect(page).toHaveURL(/\/courses\/[0-9a-f-]+$/)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Stub Study Playlist' }),
    ).toBeVisible()
    for (const title of [
      'Welcome to the course',
      'Setting up your environment',
      'Your first lesson',
    ]) {
      await expect(page.getByText(title)).toBeVisible()
    }
    await expect(
      page.getByRole('list', { name: 'Lessons' }).getByRole('listitem'),
    ).toHaveCount(3)

    expect(consoleErrors).toEqual([])
  })
})
