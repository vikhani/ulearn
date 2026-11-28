import { expect, test, type Page } from '@playwright/test'
import { apiBaseUrl, ownerAuthHeaders } from './support/api'
import {
  compilationMemberIds,
  removeAllCompilations,
} from './support/compilations'
import {
  DEEP_PLAYLIST_URL,
  FIXTURE_PLAYLIST_URL,
  markLessonComplete,
  removeAllCourses,
  resetManualProgress,
  seedCourse,
} from './support/courses'
import { signIn } from './support/session'

const UNKNOWN_COURSE_ID = '00000000-0000-0000-0000-000000000000'

function compilationMembers(page: Page) {
  return page
    .getByRole('list', { name: 'Compilation courses' })
    .getByRole('listitem')
}

function weightedProgress(page: Page) {
  return page.getByRole('region', { name: 'Weighted progress' })
}

function addCourseForm(page: Page) {
  return page.getByRole('form', { name: 'Add course' })
}

/** Navigates to the compilation list and creates a compilation through the dialog. */
async function createCompilation(page: Page, title: string) {
  await page.getByRole('link', { name: 'Compilations' }).click()
  await expect(page).toHaveURL(/\/compilations$/)
  await page.getByRole('button', { name: 'New compilation' }).click()

  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Title').fill(title)
  await dialog.getByRole('button', { name: 'Create' }).click()
  await expect(page.getByText('Compilation created')).toBeVisible()
}

/** Adds an owned course by name and waits for the member list to grow. */
async function addCourse(page: Page, name: string, expectedCount: number) {
  const form = addCourseForm(page)
  await form.getByLabel('Add a course').selectOption({ label: name })
  await form.getByRole('button', { name: 'Add course' }).click()
  await expect(compilationMembers(page)).toHaveCount(expectedCount)
}

test.describe('FLOW-6: build a compilation', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ request }) => {
    await removeAllCompilations(request)
    await removeAllCourses(request)
  })

  test.afterAll(async ({ request }) => {
    await removeAllCompilations(request)
    await removeAllCourses(request)
  })

  test('creates a compilation, reorders members, and shows weighted progress', async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })

    // Three- and five-lesson members make the weighted aggregate differ from a simple average.
    const study = await seedCourse(request, FIXTURE_PLAYLIST_URL)
    const deep = await seedCourse(request, DEEP_PLAYLIST_URL)
    await resetManualProgress(request, study)
    await resetManualProgress(request, deep)

    await signIn(page)
    await createCompilation(page, 'Full-stack Foundations')
    await page.getByRole('link', { name: /Full-stack Foundations/ }).click()
    await expect(page).toHaveURL(/\/compilations\/[0-9a-f-]+$/)

    await expect(
      weightedProgress(page).getByText('No lessons in these courses yet.'),
    ).toBeVisible()
    await expect(weightedProgress(page).getByText('—')).toBeVisible()

    await addCourse(page, 'Stub Study Playlist', 1)
    await addCourse(page, 'Stub Deep-dive Playlist', 2)

    await expect(
      weightedProgress(page).getByText(
        '0 of 8 lessons complete across members.',
      ),
    ).toBeVisible()
    await expect(weightedProgress(page).getByText('0%')).toBeVisible()

    const members = compilationMembers(page)
    await expect(members.nth(0)).toContainText('Stub Study Playlist')
    await expect(members.nth(0)).toContainText('0/3 lessons')
    await expect(members.nth(1)).toContainText('Stub Deep-dive Playlist')
    await expect(members.nth(1)).toContainText('0/5 lessons')

    await page
      .getByRole('button', { name: 'Move Stub Deep-dive Playlist up' })
      .click()
    await expect(members.nth(0)).toContainText('Stub Deep-dive Playlist')
    await expect(members.nth(1)).toContainText('Stub Study Playlist')

    await markLessonComplete(request, study.id, study.lessons[0].id)
    await markLessonComplete(request, study.id, study.lessons[1].id)
    await markLessonComplete(request, deep.id, deep.lessons[0].id)

    await page.reload()
    await expect(members.nth(0)).toContainText('Stub Deep-dive Playlist')
    await expect(members.nth(0)).toContainText('1/5 lessons')
    await expect(members.nth(1)).toContainText('Stub Study Playlist')
    await expect(members.nth(1)).toContainText('2/3 lessons')
    await expect(
      weightedProgress(page).getByText(
        '3 of 8 lessons complete across members.',
      ),
    ).toBeVisible()
    await expect(weightedProgress(page).getByText('38%')).toBeVisible()

    await page.getByRole('link', { name: 'Back to compilations' }).click()
    const card = page
      .getByRole('listitem')
      .filter({ hasText: 'Full-stack Foundations' })
    await expect(card.getByText('2 courses')).toBeVisible()
    await expect(card.getByText('38% complete')).toBeVisible()

    expect(consoleErrors).toEqual([])
  })

  test('rejects an unowned add and keeps member courses after deleting', async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })

    const study = await seedCourse(request, FIXTURE_PLAYLIST_URL)
    const deep = await seedCourse(request, DEEP_PLAYLIST_URL)
    await resetManualProgress(request, study)
    await resetManualProgress(request, deep)

    await signIn(page)
    await createCompilation(page, 'Shared Curriculum')
    await page.getByRole('link', { name: /Shared Curriculum/ }).click()
    await addCourse(page, 'Stub Study Playlist', 1)
    await addCourse(page, 'Stub Deep-dive Playlist', 2)

    const compilationId = page.url().split('/').pop()
    expect(compilationId).toBeTruthy()

    const foreign = await request.post(
      `${apiBaseUrl()}/api/compilations/${compilationId}/courses`,
      {
        headers: { ...ownerAuthHeaders(), 'Content-Type': 'application/json' },
        data: { courseId: UNKNOWN_COURSE_ID },
      },
    )
    expect(foreign.status()).toBe(404)

    const duplicate = await request.post(
      `${apiBaseUrl()}/api/compilations/${compilationId}/courses`,
      {
        headers: { ...ownerAuthHeaders(), 'Content-Type': 'application/json' },
        data: { courseId: study.id },
      },
    )
    expect(duplicate.status()).toBe(409)

    expect(await compilationMemberIds(request, compilationId!)).toEqual([
      study.id,
      deep.id,
    ])
    await page.reload()
    await expect(compilationMembers(page)).toHaveCount(2)

    await page.getByRole('button', { name: 'Delete compilation' }).click()
    const confirm = page.getByRole('dialog')
    await expect(
      confirm.getByRole('heading', { name: 'Delete compilation?' }),
    ).toBeVisible()
    await confirm.getByRole('button', { name: 'Delete', exact: true }).click()

    await expect(page).toHaveURL(/\/compilations$/)
    await expect(
      page.getByRole('heading', { name: 'No compilations yet' }),
    ).toBeVisible()

    await page.getByRole('link', { name: 'Courses' }).click()
    await expect(page).toHaveURL(/\/courses$/)
    await expect(
      page.getByRole('heading', { name: 'Stub Study Playlist' }),
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Stub Deep-dive Playlist' }),
    ).toBeVisible()

    expect(consoleErrors).toEqual([])
  })
})
