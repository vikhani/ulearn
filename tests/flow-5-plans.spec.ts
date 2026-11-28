import { expect, test, type Page } from '@playwright/test'
import {
  FIXTURE_PLAYLIST_URL,
  removeAllCourses,
  resetManualProgress,
  seedCourse,
  type SeededCourse,
} from './support/courses'
import { backdatePlanStart } from './support/plans'
import { signIn } from './support/session'

const GOAL_DATE = isoDaysFromNow(90)
const PLAN_TARGET = isoDaysFromNow(14)
// The plan window is 21 days; starting it seven days ago makes the expected-by-today completion
// exactly one lesson, so a fresh plan is behind by one lesson and each completed lesson moves the
// status on track, then ahead, then complete.
const PLAN_START = isoDaysFromNow(-7)

function isoDaysFromNow(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** Collects console errors, ignoring the Plan tab's expected "no goal/plan yet" 404 probes. */
function collectConsoleErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() !== 'error') return
    const url = message.location().url
    const isMissingGoalOrPlan =
      (url.endsWith('/goal') || url.endsWith('/plan')) &&
      message.text().includes('404')
    if (isMissingGoalOrPlan) return
    errors.push(message.text())
  })
  return errors
}

function planStatus(page: Page) {
  return page.getByRole('region', { name: 'Plan status' })
}

async function openPlanTab(page: Page, course: SeededCourse) {
  await page.goto(`/courses/${course.id}`)
  await page.getByRole('tab', { name: 'Plan' }).click()
}

async function setGoal(page: Page) {
  const goal = page.getByRole('region', { name: 'Goal' })
  await goal.getByLabel('Target date').fill(GOAL_DATE)
  await goal.getByRole('button', { name: 'Save goal' }).click()
  await expect(page.getByText('Goal saved')).toBeVisible()
}

async function createPlan(page: Page) {
  const plan = page.getByRole('region', { name: 'Study plan' })
  await plan.getByLabel('Target date').fill(PLAN_TARGET)
  await plan.getByLabel('Weekly commitment').fill('2')
  await plan.getByRole('button', { name: 'Create plan' }).click()
  await expect(page.getByText('Plan created')).toBeVisible()
}

async function markLessonComplete(page: Page, lessonTitle: string) {
  const row = page
    .getByRole('list', { name: 'Lessons' })
    .getByRole('listitem')
    .filter({ hasText: lessonTitle })
  await row
    .getByRole('button', { name: `Mark complete: ${lessonTitle}` })
    .click()
  await expect(row.getByText('Complete', { exact: true })).toBeVisible()
}

test.describe('FLOW-5: set a goal and a study plan', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ request }) => {
    await removeAllCourses(request)
  })

  test.afterAll(async ({ request }) => {
    await removeAllCourses(request)
  })

  test('sets a goal and a plan, then reports behind for the elapsed window', async ({
    page,
    request,
  }) => {
    const consoleErrors = collectConsoleErrors(page)
    const course = await seedCourse(request, FIXTURE_PLAYLIST_URL)
    await resetManualProgress(request, course)

    await signIn(page)
    await openPlanTab(page, course)
    await setGoal(page)
    await createPlan(page)

    // A freshly created plan starts its window today, so it is on track with the derived pace.
    const status = planStatus(page)
    await expect(status.getByText('On track', { exact: true })).toBeVisible()
    await expect(status.getByText(/lessons\/week/)).toBeVisible()
    await expect(status.getByText('0 of 3 lessons')).toBeVisible()

    await backdatePlanStart(course.id, PLAN_START)
    await page.reload()
    await page.getByRole('tab', { name: 'Plan' }).click()

    await expect(status.getByText('Behind', { exact: true })).toBeVisible()
    await expect(status.getByText(/lesson behind schedule/)).toBeVisible()

    await page.getByRole('link', { name: 'Plans' }).click()
    await expect(page.getByRole('heading', { name: course.name })).toBeVisible()

    expect(consoleErrors).toEqual([])
  })

  test('moves from behind to on track, ahead, and completed as lessons complete', async ({
    page,
    request,
  }) => {
    const consoleErrors = collectConsoleErrors(page)
    const course = await seedCourse(request, FIXTURE_PLAYLIST_URL)
    await resetManualProgress(request, course)

    await signIn(page)
    await openPlanTab(page, course)
    await createPlan(page)
    await backdatePlanStart(course.id, PLAN_START)

    await page.reload()
    await page.getByRole('tab', { name: 'Plan' }).click()
    await expect(
      planStatus(page).getByText('Behind', { exact: true }),
    ).toBeVisible()

    await page.getByRole('tab', { name: 'Lessons' }).click()
    await markLessonComplete(page, course.lessons[0].title)
    await page.reload()
    await page.getByRole('tab', { name: 'Plan' }).click()
    await expect(
      planStatus(page).getByText('On track', { exact: true }),
    ).toBeVisible()

    await page.getByRole('tab', { name: 'Lessons' }).click()
    await markLessonComplete(page, course.lessons[1].title)
    await page.reload()
    await page.getByRole('tab', { name: 'Plan' }).click()
    await expect(
      planStatus(page).getByText('Ahead', { exact: true }),
    ).toBeVisible()

    await page.getByRole('tab', { name: 'Lessons' }).click()
    await markLessonComplete(page, course.lessons[2].title)
    await page.reload()
    await page.getByRole('tab', { name: 'Plan' }).click()

    const status = planStatus(page)
    await expect(
      status.getByText('Course complete — this plan is finished.'),
    ).toBeVisible()
    await expect(status.getByText('3 of 3 lessons')).toBeVisible()

    expect(consoleErrors).toEqual([])
  })

  test('rejects a target date before the plan start with inline validation', async ({
    page,
    request,
  }) => {
    const consoleErrors = collectConsoleErrors(page)
    const course = await seedCourse(request, FIXTURE_PLAYLIST_URL)
    await resetManualProgress(request, course)

    let createRequests = 0
    page.on('request', (request) => {
      if (
        request.method() === 'POST' &&
        request.url().endsWith(`/api/courses/${course.id}/plan`)
      ) {
        createRequests += 1
      }
    })

    await signIn(page)
    await openPlanTab(page, course)

    const plan = page.getByRole('region', { name: 'Study plan' })
    await plan.getByLabel('Target date').fill(isoDaysFromNow(-1))
    await plan.getByLabel('Weekly commitment').fill('2')
    await plan.getByRole('button', { name: 'Create plan' }).click()

    await expect(plan.getByRole('alert')).toHaveText(
      'The target date must be after the plan start',
    )
    await expect(planStatus(page)).toHaveCount(0)
    await expect(page.getByText('Plan created')).toHaveCount(0)
    expect(createRequests).toBe(0)

    expect(consoleErrors).toEqual([])
  })
})
