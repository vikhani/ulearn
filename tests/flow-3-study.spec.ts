import { expect, test, type Page } from '@playwright/test'
import {
  PRACTICE_PLAYLIST_URL,
  removeAllCourses,
  seedCourse,
  type SeededCourse,
} from './support/courses'
import { signIn } from './support/session'
import { stubYouTubePlayer, YT_STATE } from './support/youtube'

const COMPLETION_THRESHOLD = 0.95

function lessonRows(page: Page) {
  return page.getByRole('list', { name: 'Lessons' }).getByRole('listitem')
}

function lessonRow(page: Page, title: string) {
  return lessonRows(page).filter({ hasText: title })
}

function progressSummary(page: Page) {
  return page.getByText(/^\d+\/\d+ complete · \d+%$/)
}

function summaryText(completed: number, total: number) {
  return `${completed}/${total} complete · ${Math.round((completed * 100) / total)}%`
}

async function readProgress(page: Page) {
  const text = await progressSummary(page).textContent()
  const match = text?.match(/(\d+)\/(\d+) complete/)
  if (!match) throw new Error(`Unexpected progress summary: ${text}`)
  return { completed: Number(match[1]), total: Number(match[2]) }
}

/**
 * Picks the first lesson still marked "In progress" so the heartbeat drives a real transition.
 * When every lesson is already complete (a repeated run) it falls back to the first lesson.
 */
async function firstIncompleteLesson(page: Page, course: SeededCourse) {
  for (const lesson of course.lessons) {
    const row = lessonRow(page, lesson.title)
    if (await row.getByText('In progress', { exact: true }).isVisible()) {
      return { lesson, row, wasIncomplete: true }
    }
  }
  const lesson = course.lessons[0]
  return { lesson, row: lessonRow(page, lesson.title), wasIncomplete: false }
}

async function openCourse(page: Page, course: SeededCourse) {
  await page.goto(`/courses/${course.id}`)
  await expect(
    page.getByRole('heading', { level: 1, name: 'Stub Practice Playlist' }),
  ).toBeVisible()
}

async function selectLesson(page: Page, course: SeededCourse) {
  const target = await firstIncompleteLesson(page, course)
  await target.row
    .getByRole('button', { name: target.lesson.title, exact: true })
    .click()
  await page.waitForFunction(() => window.__youtubeStub?.players === 1)
  return target
}

/** Drives one playing-then-paused cycle at the given position, which flushes a heartbeat. */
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

function thresholdSeconds(durationSeconds: number) {
  return Math.ceil(durationSeconds * COMPLETION_THRESHOLD)
}

test.describe('FLOW-3: study a lesson with automatic progress', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ request }) => {
    await removeAllCourses(request)
  })

  test.afterAll(async ({ request }) => {
    await removeAllCourses(request)
  })

  test('drives heartbeats to the completion threshold and persists after reload', async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })

    const course = await seedCourse(request, PRACTICE_PLAYLIST_URL)
    await stubYouTubePlayer(page)
    await signIn(page)

    await openCourse(page, course)
    const initial = await readProgress(page)
    expect(initial.total).toBe(course.lessons.length)

    const target = await selectLesson(page, course)

    const watchedSeconds = thresholdSeconds(target.lesson.durationSeconds)
    const heartbeat = page.waitForRequest(
      (request) =>
        request.url().includes('/heartbeat') && request.method() === 'POST',
    )
    await heartbeatAt(page, watchedSeconds)
    expect((await heartbeat).postDataJSON()).toEqual({ watchedSeconds })

    await expect(
      target.row.getByText('Complete', { exact: true }),
    ).toBeVisible()

    const expected = summaryText(
      initial.completed + (target.wasIncomplete ? 1 : 0),
      initial.total,
    )
    await expect(progressSummary(page)).toHaveText(expected)

    await page.reload()
    await expect(progressSummary(page)).toHaveText(expected)
    await expect(
      lessonRow(page, target.lesson.title).getByText('Complete', {
        exact: true,
      }),
    ).toBeVisible()

    expect(consoleErrors).toEqual([])
  })

  test('survives a failed heartbeat and completes the lesson on the next one', async ({
    page,
    request,
  }) => {
    const course = await seedCourse(request, PRACTICE_PLAYLIST_URL)
    await stubYouTubePlayer(page)

    let failedOnce = false
    await page.route('**/heartbeat', async (route) => {
      if (route.request().method() !== 'POST' || failedOnce) {
        await route.continue()
        return
      }
      failedOnce = true
      await route.fulfill({
        status: 500,
        contentType: 'application/problem+json',
        headers: {
          'Access-Control-Allow-Origin':
            route.request().headers()['origin'] ?? 'http://localhost:5173',
        },
        body: JSON.stringify({
          status: 500,
          title: 'Internal Server Error',
        }),
      })
    })

    await signIn(page)
    await openCourse(page, course)
    const target = await selectLesson(page, course)

    const watchedSeconds = thresholdSeconds(target.lesson.durationSeconds)
    const failedHeartbeat = page.waitForResponse(
      (response) =>
        response.url().includes('/heartbeat') &&
        response.request().method() === 'POST' &&
        response.status() === 500,
    )
    await heartbeatAt(page, watchedSeconds)
    await failedHeartbeat

    await expect(page.getByRole('alert')).toHaveCount(0)
    await expect(target.row).toBeVisible()
    await expect(
      page.getByRole('progressbar', { name: 'Course progress' }),
    ).toBeVisible()

    const completedHeartbeat = page.waitForResponse(
      (response) =>
        response.url().includes('/heartbeat') &&
        response.request().method() === 'POST' &&
        response.status() === 200,
    )
    await heartbeatAt(page, watchedSeconds)
    await completedHeartbeat

    await expect(
      target.row.getByText('Complete', { exact: true }),
    ).toBeVisible()
  })
})
