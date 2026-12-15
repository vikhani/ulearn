import { expect, test, type Page } from '@playwright/test'
import {
  FIXTURE_PLAYLIST_URL,
  removeAllCourses,
  resetManualProgress,
  seedCourse,
} from './support/courses'
import { signIn } from './support/session'
import { stubYouTubePlayer, YT_STATE } from './support/youtube'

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

/** Drives one playing-then-paused cycle at the given position, flushing a heartbeat. */
async function heartbeatAt(page: Page, watchedSeconds: number) {
  await page.evaluate(
    ({ seconds, playing, paused }) => {
      window.__youtubeStub?.setCurrentTime(seconds)
      window.__youtubeStub?.emit(playing)
      window.__youtubeStub?.emit(paused)
    },
    {
      seconds: watchedSeconds,
      playing: YT_STATE.playing,
      paused: YT_STATE.paused,
    },
  )
}

function corsHeaders(request: {
  headers: () => Record<string, string>
}): Record<string, string> {
  return {
    'Access-Control-Allow-Origin':
      request.headers()['origin'] ?? 'http://localhost:5173',
  }
}

test.describe('FLOW-4: adjust progress manually', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ request }) => {
    await removeAllCourses(request)
  })

  test.afterAll(async ({ request }) => {
    await removeAllCourses(request)
  })

  test('marks a lesson complete, survives a heartbeat, and clears back to automatic', async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })

    const course = await seedCourse(request, FIXTURE_PLAYLIST_URL)
    await resetManualProgress(request, course)
    await stubYouTubePlayer(page)
    await signIn(page)
    await page.goto(`/courses/${course.id}`)

    const total = course.lessons.length
    const lesson = course.lessons[0]
    const row = lessonRow(page, lesson.title)

    await expect(
      page.getByRole('heading', { level: 1, name: 'Stub Study Playlist' }),
    ).toBeVisible()
    await expect(progressSummary(page)).toHaveText(summaryText(0, total))

    await row
      .getByRole('button', { name: `Mark complete: ${lesson.title}` })
      .click()
    await expect(row.getByText('Complete', { exact: true })).toBeVisible()
    await expect(progressSummary(page)).toHaveText(summaryText(1, total))

    await page.reload()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Stub Study Playlist' }),
    ).toBeVisible()
    await expect(progressSummary(page)).toHaveText(summaryText(1, total))
    await expect(
      lessonRow(page, lesson.title).getByRole('button', {
        name: lesson.title,
        exact: true,
      }),
    ).toBeVisible()

    await lessonRow(page, lesson.title)
      .getByRole('button', { name: lesson.title, exact: true })
      .click()
    await page.waitForFunction(() => window.__youtubeStub?.players === 1)

    const heartbeat = page.waitForResponse(
      (response) =>
        response.url().includes('/heartbeat') &&
        response.request().method() === 'POST' &&
        response.status() === 200,
    )
    await heartbeatAt(page, 10)
    await heartbeat

    await expect(row.getByText('Complete', { exact: true })).toBeVisible()
    await expect(progressSummary(page)).toHaveText(summaryText(1, total))

    await row
      .getByRole('button', { name: `Clear manual mark: ${lesson.title}` })
      .click()
    await expect(row.getByText('In progress', { exact: true })).toBeVisible()
    await expect(progressSummary(page)).toHaveText(summaryText(0, total))
    await expect(
      row.getByRole('button', { name: `Mark complete: ${lesson.title}` }),
    ).toBeEnabled()

    expect(consoleErrors).toEqual([])
  })

  test('counts an unavailable lesson marked complete toward progress', async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })

    const course = await seedCourse(request, FIXTURE_PLAYLIST_URL)
    await resetManualProgress(request, course)
    const total = course.lessons.length
    const lesson = course.lessons[2]

    await page.route(
      new RegExp(`/api/courses/${course.id}$`),
      async (route) => {
        const response = await route.fetch()
        const body = (await response.json()) as {
          lessons: { id: string; available: boolean }[]
        }
        body.lessons = body.lessons.map((item) =>
          item.id === lesson.id ? { ...item, available: false } : item,
        )
        await route.fulfill({ response, json: body })
      },
    )

    await signIn(page)
    await page.goto(`/courses/${course.id}`)

    const row = lessonRow(page, lesson.title)
    await expect(
      row.getByText('Unavailable — mark complete manually'),
    ).toBeVisible()
    await expect(progressSummary(page)).toHaveText(summaryText(0, total))

    await row
      .getByRole('button', { name: `Mark complete: ${lesson.title}` })
      .click()
    await expect(row.getByText('Complete', { exact: true })).toBeVisible()
    await expect(progressSummary(page)).toHaveText(summaryText(1, total))

    expect(consoleErrors).toEqual([])
  })

  test('shows a toast and leaves the lesson unchanged when the mark fails', async ({
    page,
    request,
  }) => {
    const course = await seedCourse(request, FIXTURE_PLAYLIST_URL)
    await resetManualProgress(request, course)
    const total = course.lessons.length
    const lesson = course.lessons[1]

    await signIn(page)
    await page.goto(`/courses/${course.id}`)

    const row = lessonRow(page, lesson.title)
    await expect(progressSummary(page)).toHaveText(summaryText(0, total))

    await page.route('**/lessons/*/progress', async (route) => {
      if (route.request().method() !== 'PUT') {
        await route.continue()
        return
      }
      await route.fulfill({
        status: 404,
        contentType: 'application/problem+json',
        headers: corsHeaders(route.request()),
        body: JSON.stringify({
          type: 'about:blank',
          title: 'Lesson not found',
          status: 404,
          detail: 'Lesson not found',
        }),
      })
    })

    await row
      .getByRole('button', { name: `Mark complete: ${lesson.title}` })
      .click()

    await expect(
      page.getByText('This lesson is no longer in the course.'),
    ).toBeVisible()
    await expect(row.getByText('In progress', { exact: true })).toBeVisible()
    await expect(progressSummary(page)).toHaveText(summaryText(0, total))
    await expect(
      row.getByRole('button', { name: `Mark complete: ${lesson.title}` }),
    ).toBeEnabled()
  })
})
