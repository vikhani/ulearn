import { expect, test } from '@playwright/test'
import {
  FIXTURE_PLAYLIST_URL,
  removeAllCourses,
  seedCourse,
} from './support/courses'
import { signIn } from './support/session'

test.describe('FLOW-7: share a course and view it publicly', () => {
  test.beforeEach(async ({ request }) => {
    await removeAllCourses(request)
  })

  test('creates a share link that renders read-only for an anonymous visitor', async ({
    page,
    browser,
    request,
  }) => {
    const course = await seedCourse(request, FIXTURE_PLAYLIST_URL)
    const consoleErrors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })

    await signIn(page)
    await page.goto(`/courses/${course.id}`)
    await expect(
      page.getByRole('heading', { level: 1, name: course.name }),
    ).toBeVisible()

    await page.getByRole('button', { name: 'Share' }).click()
    const dialog = page.getByRole('dialog')
    await expect(
      dialog.getByRole('heading', { name: `Share “${course.name}”` }),
    ).toBeVisible()
    await dialog.getByRole('button', { name: 'Create link' }).click()

    const shareUrl = await dialog.getByLabel('New share link').inputValue()
    expect(shareUrl).toMatch(/\/s\/[A-Za-z0-9_-]{43}$/)
    await expect(
      dialog.getByRole('button', { name: 'Shared' }),
    ).toHaveAttribute('aria-pressed', 'true')

    const anonymous = await browser.newContext()
    const anonymousPage = await anonymous.newPage()
    const publicErrors: string[] = []
    anonymousPage.on('console', (message) => {
      if (message.type() === 'error') publicErrors.push(message.text())
    })

    await anonymousPage.goto(shareUrl)
    await expect(
      anonymousPage.getByRole('heading', { level: 1, name: course.name }),
    ).toBeVisible()
    await expect(anonymousPage.getByText('Shared course')).toBeVisible()
    await expect(
      anonymousPage
        .getByRole('list', { name: 'Shared lessons' })
        .getByRole('listitem'),
    ).toHaveCount(course.lessons.length)
    await expect(
      anonymousPage.getByText(
        'Read-only view. Progress is not shared, and there is nothing to import.',
      ),
    ).toBeVisible()
    await expect(
      anonymousPage.getByRole('button', { name: /Mark complete|Import/ }),
    ).toHaveCount(0)
    expect(publicErrors).toEqual([])

    await page.getByRole('button', { name: 'Revoke' }).click()
    await expect(dialog.getByText('No active links.')).toBeVisible()

    await anonymousPage.reload()
    await expect(
      anonymousPage.getByRole('heading', { name: "This link isn't available" }),
    ).toBeVisible()

    expect(consoleErrors).toEqual([])
    await anonymous.close()
  })

  test('creates a custom share link, opens it anonymously, and rejects a duplicate', async ({
    page,
    browser,
    request,
  }) => {
    const course = await seedCourse(request, FIXTURE_PLAYLIST_URL)
    const slug = `my-shared-course-${Date.now()}`

    await signIn(page)
    await page.goto(`/courses/${course.id}`)
    await page.getByRole('button', { name: 'Share' }).click()
    const dialog = page.getByRole('dialog')

    await dialog.getByLabel('Custom link (optional)').fill(slug)
    await dialog.getByRole('button', { name: 'Create link' }).click()

    const shareUrl = await dialog.getByLabel('New share link').inputValue()
    expect(shareUrl).toMatch(new RegExp(`/s/${slug}$`))

    const anonymous = await browser.newContext()
    const anonymousPage = await anonymous.newPage()
    await anonymousPage.goto(shareUrl)
    await expect(
      anonymousPage.getByRole('heading', { level: 1, name: course.name }),
    ).toBeVisible()
    await anonymous.close()

    await dialog.getByLabel('Custom link (optional)').fill(slug)
    await dialog.getByRole('button', { name: 'Create link' }).click()
    await expect(
      page.getByText('That share link is already taken'),
    ).toBeVisible()
  })

  test('shows a not-found page for an unknown token', async ({ browser }) => {
    const anonymous = await browser.newContext()
    const anonymousPage = await anonymous.newPage()

    await anonymousPage.goto('/s/this-token-does-not-exist')
    await expect(
      anonymousPage.getByRole('heading', { name: "This link isn't available" }),
    ).toBeVisible()

    await anonymous.close()
  })
})
