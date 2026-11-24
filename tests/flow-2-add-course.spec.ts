import { expect, test } from '@playwright/test'
import { FIXTURE_PLAYLIST_URL, removeFixtureCourses } from './support/courses'
import { signIn } from './support/session'

const LESSON_TITLES = [
  'Welcome to the course',
  'Setting up your environment',
  'Your first lesson',
]

test.describe('FLOW-2: add a course by URL', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ request }) => {
    await removeFixtureCourses(request)
  })

  test('adds a playlist, lists it, opens ordered lessons, and persists after reload', async ({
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

    await page.reload()
    await expect(
      page.getByRole('heading', { name: 'Stub Study Playlist' }),
    ).toBeVisible()

    await page.getByRole('link', { name: /Stub Study Playlist/ }).click()

    await expect(page).toHaveURL(/\/courses\/[0-9a-f-]+$/)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Stub Study Playlist' }),
    ).toBeVisible()

    const lessons = page
      .getByRole('list', { name: 'Lessons' })
      .getByRole('listitem')
    await expect(lessons).toHaveCount(LESSON_TITLES.length)
    for (const [index, title] of LESSON_TITLES.entries()) {
      await expect(lessons.nth(index)).toContainText(title)
    }

    await page.reload()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Stub Study Playlist' }),
    ).toBeVisible()
    await expect(
      page.getByRole('list', { name: 'Lessons' }).getByRole('listitem'),
    ).toHaveCount(LESSON_TITLES.length)

    expect(consoleErrors).toEqual([])
  })

  test('rejects a non-playlist URL and adds nothing', async ({ page }) => {
    await signIn(page)
    await expect(page.getByText('No courses yet')).toBeVisible()

    await page.getByRole('button', { name: 'Add course' }).click()
    const dialog = page.getByRole('dialog')
    await dialog
      .getByLabel('Playlist URL')
      .fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
    await dialog.getByRole('button', { name: 'Add', exact: true }).click()

    await expect(dialog.getByRole('alert')).toHaveText(
      "That isn't a YouTube playlist URL",
    )
    await expect(dialog).toBeVisible()

    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await expect(page.getByText('No courses yet')).toBeVisible()
  })

  test('reports a duplicate playlist', async ({ page }) => {
    await signIn(page)
    await expect(page.getByText('No courses yet')).toBeVisible()

    await page.getByRole('button', { name: 'Add course' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Playlist URL').fill(FIXTURE_PLAYLIST_URL)
    await dialog.getByRole('button', { name: 'Add', exact: true }).click()
    await expect(page.getByText('Course added')).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Stub Study Playlist' }),
    ).toHaveCount(1)

    await page.getByRole('button', { name: 'Add course' }).click()
    const duplicateDialog = page.getByRole('dialog')
    await duplicateDialog.getByLabel('Playlist URL').fill(FIXTURE_PLAYLIST_URL)
    await duplicateDialog
      .getByRole('button', { name: 'Add', exact: true })
      .click()

    await expect(duplicateDialog.getByRole('alert')).toHaveText(
      'You already added this playlist',
    )
    await expect(duplicateDialog).toBeVisible()
  })
})
