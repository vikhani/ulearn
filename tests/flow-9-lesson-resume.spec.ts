import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import { apiBaseUrl, ownerAuthHeaders } from './support/api'
import {
  DEEP_PLAYLIST_URL,
  removeAllCourses,
  seedCourse,
} from './support/courses'
import { signIn } from './support/session'
import { stubYouTubePlayer, YT_STATE } from './support/youtube'

const DEEP_PLAYLIST_ID = 'PLstubDeep01'
const COMPLETION_THRESHOLD = 0.95

function lessonRow(page: Page, title: string) {
  return page
    .getByRole('list', { name: 'Lessons' })
    .getByRole('listitem')
    .filter({ hasText: title })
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

async function waitForHeartbeat(page: Page) {
  await page.waitForResponse(
    (response) =>
      response.url().includes('/heartbeat') &&
      response.request().method() === 'POST' &&
      response.status() === 200,
  )
}

/**
 * Seeds a course whose lessons include a brand-new video added to the stub fixture. The fresh video
 * id has no stored progress, so each run starts from a known, un-watched lesson regardless of what
 * previous runs left behind.
 */
async function seedCourseWithFreshLesson(
  request: APIRequestContext,
  title: string,
  durationSeconds: number,
): Promise<string> {
  const videoId = `stubResume${Date.now()}${Math.floor(Math.random() * 1000)}`
  const addVideo = await request.post(
    `${apiBaseUrl()}/api/stub/playlists/${DEEP_PLAYLIST_ID}/videos`,
    {
      headers: { ...ownerAuthHeaders(), 'Content-Type': 'application/json' },
      data: { videoId, title, durationSeconds },
    },
  )
  expect(addVideo.status()).toBe(201)

  const course = await seedCourse(request, DEEP_PLAYLIST_URL)
  const resync = await request.post(
    `${apiBaseUrl()}/api/courses/${course.id}/resync`,
    { headers: ownerAuthHeaders() },
  )
  expect(resync.ok()).toBe(true)
  return course.id
}

async function selectLesson(page: Page, title: string) {
  await lessonRow(page, title)
    .getByRole('button', { name: title, exact: true })
    .click()
  await page.waitForFunction(() => window.__youtubeStub?.players === 1)
}

test.describe('FLOW-9: resume a lesson from where it stopped', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ request }) => {
    await removeAllCourses(request)
  })

  test.afterAll(async ({ request }) => {
    await removeAllCourses(request)
  })

  test('resumes an in-progress lesson and shows its watched progress', async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })

    const title = `Resume ${Date.now()}`
    const courseId = await seedCourseWithFreshLesson(request, title, 100)
    await stubYouTubePlayer(page)
    await signIn(page)
    await page.goto(`/courses/${courseId}`)

    const row = lessonRow(page, title)
    await expect(row.getByText('0%')).toBeVisible()

    await selectLesson(page, title)
    expect(
      await page.evaluate(() => window.__youtubeStub?.playerVars?.start),
    ).toBeUndefined()

    const watchedSeconds = 20
    const heartbeat = waitForHeartbeat(page)
    await heartbeatAt(page, watchedSeconds)
    await heartbeat

    await expect(
      row.getByRole('progressbar', { name: `Watched progress: ${title}` }),
    ).toHaveAttribute('value', '20')
    await expect(row.getByText('20%')).toBeVisible()

    await page.reload()
    await selectLesson(page, title)
    expect(
      await page.evaluate(() => window.__youtubeStub?.playerVars?.start),
    ).toBe(watchedSeconds)

    expect(consoleErrors).toEqual([])
  })

  test('restarts a lesson whose position is at or beyond the threshold', async ({
    page,
    request,
  }) => {
    const title = `Restart ${Date.now()}`
    const courseId = await seedCourseWithFreshLesson(request, title, 100)
    await stubYouTubePlayer(page)
    await signIn(page)
    await page.goto(`/courses/${courseId}`)

    await selectLesson(page, title)

    const watchedSeconds = Math.ceil(100 * COMPLETION_THRESHOLD)
    const heartbeat = waitForHeartbeat(page)
    await heartbeatAt(page, watchedSeconds)
    await heartbeat

    const row = lessonRow(page, title)
    await expect(row.getByText('Complete', { exact: true })).toBeVisible()
    await expect(row.getByText('95%')).toBeVisible()

    await page.reload()
    await selectLesson(page, title)
    expect(
      await page.evaluate(() => window.__youtubeStub?.playerVars?.start),
    ).toBeUndefined()
  })

  test('shows zero progress for a lesson with no watched time', async ({
    page,
    request,
  }) => {
    const title = `Unwatched ${Date.now()}`
    const courseId = await seedCourseWithFreshLesson(request, title, 100)
    await stubYouTubePlayer(page)
    await signIn(page)
    await page.goto(`/courses/${courseId}`)

    const row = lessonRow(page, title)
    await expect(row.getByText('0%')).toBeVisible()
    await expect(
      row.getByRole('progressbar', { name: `Watched progress: ${title}` }),
    ).toHaveAttribute('value', '0')
  })
})
