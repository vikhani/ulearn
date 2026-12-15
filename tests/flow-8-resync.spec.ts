import { expect, test, type Page } from '@playwright/test'
import {
  FIXTURE_PLAYLIST_ID,
  FIXTURE_PLAYLIST_URL,
  addStubPlaylistVideo,
  markLessonComplete,
  removeAllCourses,
  removeStubPlaylistVideo,
  resetFixturePlaylist,
  resetPlaylistSnapshot,
  seedCourse,
} from './support/courses'
import { signIn } from './support/session'

function lessonRow(page: Page, title: string) {
  return page
    .getByRole('list', { name: 'Lessons' })
    .getByRole('listitem')
    .filter({ hasText: title })
}

function progressSummary(page: Page) {
  return page.getByText(/^\d+\/\d+ complete · \d+%$/)
}

function summaryText(completed: number, total: number) {
  return `${completed}/${total} complete · ${Math.round((completed * 100) / total)}%`
}

function corsHeaders(request: {
  headers: () => Record<string, string>
}): Record<string, string> {
  return {
    'Access-Control-Allow-Origin':
      request.headers()['origin'] ?? 'http://localhost:5173',
  }
}

const ADDED_VIDEO = {
  videoId: 'stubVideo004',
  title: 'A newly added lesson',
  durationSeconds: 42,
}

test.describe('FLOW-8: re-sync a course against its playlist', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ request }) => {
    await resetFixturePlaylist(request)
    await resetPlaylistSnapshot(FIXTURE_PLAYLIST_ID)
    await removeAllCourses(request)
  })

  test.afterAll(async ({ request }) => {
    await removeAllCourses(request)
    await resetPlaylistSnapshot(FIXTURE_PLAYLIST_ID)
    await resetFixturePlaylist(request)
  })

  test('re-sync adds a new lesson and preserves existing progress', async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })

    const course = await seedCourse(request, FIXTURE_PLAYLIST_URL)
    await markLessonComplete(request, course.id, course.lessons[0].id)
    await addStubPlaylistVideo(request, FIXTURE_PLAYLIST_ID, ADDED_VIDEO)

    await signIn(page)
    await page.goto(`/courses/${course.id}`)

    const lessons = page
      .getByRole('list', { name: 'Lessons' })
      .getByRole('listitem')
    await expect(lessons).toHaveCount(course.lessons.length)
    await expect(
      lessonRow(page, course.lessons[0].title).getByText('Complete', {
        exact: true,
      }),
    ).toBeVisible()
    await expect(progressSummary(page)).toHaveText(
      summaryText(1, course.lessons.length),
    )

    const resyncResponse = page.waitForResponse(
      (response) =>
        response.url().includes(`/api/courses/${course.id}/resync`) &&
        response.request().method() === 'POST' &&
        response.status() === 200,
    )
    await page.getByRole('button', { name: 'Re-sync' }).click()
    await resyncResponse

    await expect(page.getByText('Course re-synced')).toBeVisible()
    await expect(lessons).toHaveCount(course.lessons.length + 1)
    await expect(lessonRow(page, ADDED_VIDEO.title)).toBeVisible()
    await expect(
      lessonRow(page, course.lessons[0].title).getByText('Complete', {
        exact: true,
      }),
    ).toBeVisible()
    await expect(progressSummary(page)).toHaveText(
      summaryText(1, course.lessons.length + 1),
    )

    await page.reload()
    await expect(lessons).toHaveCount(course.lessons.length + 1)
    await expect(lessonRow(page, ADDED_VIDEO.title)).toBeVisible()
    await expect(
      lessonRow(page, course.lessons[0].title).getByText('Complete', {
        exact: true,
      }),
    ).toBeVisible()

    expect(consoleErrors).toEqual([])
  })

  test('re-sync marks a removed lesson unavailable while retaining it', async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })

    const course = await seedCourse(request, FIXTURE_PLAYLIST_URL)
    await markLessonComplete(request, course.id, course.lessons[1].id)
    const removedLesson = course.lessons[2]

    await removeStubPlaylistVideo(
      request,
      FIXTURE_PLAYLIST_ID,
      removedLesson.videoId,
    )

    await signIn(page)
    await page.goto(`/courses/${course.id}`)

    await expect(progressSummary(page)).toHaveText(
      summaryText(1, course.lessons.length),
    )

    const resyncResponse = page.waitForResponse(
      (response) =>
        response.url().includes(`/api/courses/${course.id}/resync`) &&
        response.request().method() === 'POST' &&
        response.status() === 200,
    )
    await page.getByRole('button', { name: 'Re-sync' }).click()
    await resyncResponse

    await expect(page.getByText('Course re-synced')).toBeVisible()
    const removedRow = lessonRow(page, removedLesson.title)
    await expect(removedRow).toBeVisible()
    await expect(
      removedRow.getByText('Unavailable — mark complete manually'),
    ).toBeVisible()
    await expect(
      removedRow.getByRole('button', {
        name: `Mark complete: ${removedLesson.title}`,
      }),
    ).toBeVisible()
    // Removed lesson is retained; progress on other lessons is preserved.
    await expect(
      lessonRow(page, course.lessons[1].title).getByText('Complete', {
        exact: true,
      }),
    ).toBeVisible()
    await expect(progressSummary(page)).toHaveText(
      summaryText(1, course.lessons.length),
    )

    expect(consoleErrors).toEqual([])
  })

  test('a 503 re-sync failure shows a retriable toast and leaves the list unchanged', async ({
    page,
    request,
  }) => {
    const course = await seedCourse(request, FIXTURE_PLAYLIST_URL)

    await signIn(page)
    await page.goto(`/courses/${course.id}`)

    const lessons = page
      .getByRole('list', { name: 'Lessons' })
      .getByRole('listitem')
    await expect(lessons).toHaveCount(course.lessons.length)

    await page.route('**/api/courses/*/resync', async (route) => {
      if (route.request().method() !== 'POST') {
        await route.continue()
        return
      }
      await route.fulfill({
        status: 503,
        contentType: 'application/problem+json',
        headers: corsHeaders(route.request()),
        body: JSON.stringify({
          type: 'about:blank',
          title: 'Service Unavailable',
          status: 503,
          detail: 'YouTube is busy',
        }),
      })
    })

    await page.getByRole('button', { name: 'Re-sync' }).click()

    await expect(
      page.getByText('YouTube is busy, try again later'),
    ).toBeVisible()
    await expect(lessons).toHaveCount(course.lessons.length)
    await expect(lessonRow(page, ADDED_VIDEO.title)).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Re-sync' })).toBeEnabled()
  })
})
