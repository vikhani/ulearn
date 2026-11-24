import { expect, test, type Page } from '@playwright/test'
import {
  FIXTURE_PLAYLIST_URL,
  removeAllCourses,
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

test.describe('FLOW-4: adjust progress manually', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ request }) => {
    await removeAllCourses(request)
  })

  test.afterAll(async ({ request }) => {
    await removeAllCourses(request)
  })

  test('marks a lesson complete and clears the mark, surviving a reload', async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })

    const course = await seedCourse(request, FIXTURE_PLAYLIST_URL)
    const lesson = course.lessons[0]
    await signIn(page)
    await page.goto(`/courses/${course.id}`)

    await expect(
      page.getByRole('heading', { level: 1, name: 'Stub Study Playlist' }),
    ).toBeVisible()
    await expect(progressSummary(page)).toHaveText(
      summaryText(0, course.lessons.length),
    )

    const marked = page.waitForResponse(
      (response) =>
        response.url().includes(`/lessons/${lesson.id}/progress`) &&
        response.request().method() === 'PUT' &&
        response.status() === 200,
    )
    await lessonRow(page, lesson.title)
      .getByRole('button', { name: `Mark complete: ${lesson.title}` })
      .click()
    await marked

    await expect(
      lessonRow(page, lesson.title).getByText('Complete', { exact: true }),
    ).toBeVisible()
    await expect(progressSummary(page)).toHaveText(
      summaryText(1, course.lessons.length),
    )

    await page.reload()
    await expect(progressSummary(page)).toHaveText(
      summaryText(1, course.lessons.length),
    )

    const cleared = page.waitForResponse(
      (response) =>
        response.url().includes(`/lessons/${lesson.id}/progress`) &&
        response.request().method() === 'DELETE' &&
        response.status() === 200,
    )
    await lessonRow(page, lesson.title)
      .getByRole('button', { name: `Clear manual mark: ${lesson.title}` })
      .click()
    await cleared

    await expect(
      lessonRow(page, lesson.title).getByText('In progress', { exact: true }),
    ).toBeVisible()
    await expect(progressSummary(page)).toHaveText(
      summaryText(0, course.lessons.length),
    )
    await expect(
      lessonRow(page, lesson.title).getByRole('button', {
        name: `Mark complete: ${lesson.title}`,
      }),
    ).toBeVisible()

    expect(consoleErrors).toEqual([])
  })
})