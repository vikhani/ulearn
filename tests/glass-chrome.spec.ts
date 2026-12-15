import { expect, test, type Locator } from '@playwright/test'
import {
  DEEP_PLAYLIST_URL,
  FIXTURE_PLAYLIST_URL,
  removeAllCourses,
  seedCourse,
} from './support/courses'
import { bootstrapCredentials } from './support/credentials'
import { signIn } from './support/session'

const { username } = bootstrapCredentials()

/** Alpha channel of a computed CSS color, defaulting to opaque. */
function colorAlpha(color: string): number {
  const match = color.match(/rgba?\(([^)]+)\)/)
  if (!match) return 1
  const parts = match[1].split(',').map((part) => part.trim())
  return parts.length === 4 ? Number(parts[3]) : 1
}

async function backgroundAlpha(locator: Locator): Promise<number> {
  const color = await locator.evaluate((el) =>
    getComputedStyle(el).backgroundColor,
  )
  return colorAlpha(color)
}

test.describe('Visual language: glass chrome', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ request }) => {
    await removeAllCourses(request)
  })

  test('the floating glass navigation pill stays put while content scrolls beneath', async ({
    page,
    request,
  }) => {
    const course = await seedCourse(request, DEEP_PLAYLIST_URL)
    await page.setViewportSize({ width: 1366, height: 400 })
    await signIn(page)
    await page.goto(`/courses/${course.id}`)
    await expect(
      page.getByRole('list', { name: 'Lessons' }).getByRole('listitem'),
    ).toHaveCount(5)

    const header = page.getByRole('banner')
    const pill = page.getByRole('navigation', { name: 'Main' })

    expect(await header.evaluate((el) => getComputedStyle(el).position)).toBe(
      'sticky',
    )
    expect(
      await pill.evaluate((el) => getComputedStyle(el).backdropFilter),
    ).toContain('blur(')
    expect(
      await pill.evaluate((el) => getComputedStyle(el).borderRadius),
    ).not.toBe('0px')

    const main = page.getByRole('main')
    const mainBefore = await main.boundingBox()
    expect(
      await page.evaluate(
        () => document.documentElement.scrollHeight > window.innerHeight,
      ),
    ).toBe(true)

    await page.evaluate(() => window.scrollTo(0, 400))

    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
    const headerBox = await header.boundingBox()
    const mainAfter = await main.boundingBox()
    expect(headerBox?.y ?? 99).toBeLessThanOrEqual(1)
    expect(mainAfter?.y ?? 99).toBeLessThan(mainBefore?.y ?? -1)
  })

  test('a dialog renders with a translucent background', async ({ page }) => {
    await signIn(page)
    await page.getByRole('button', { name: 'Add course' }).click()

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    expect(await backgroundAlpha(dialog)).toBeLessThan(1)
  })

  test('the account menu renders with a translucent background', async ({
    page,
  }) => {
    await signIn(page)
    await page.getByRole('button', { name: username }).click()

    const menu = page.getByRole('menu')
    await expect(menu).toBeVisible()
    expect(await backgroundAlpha(menu)).toBeLessThan(1)
  })

  test('a toast renders with a translucent background', async ({ page }) => {
    await signIn(page)
    await page.getByRole('button', { name: 'Add course' }).click()

    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Playlist URL').fill(FIXTURE_PLAYLIST_URL)
    await dialog.getByRole('button', { name: 'Add', exact: true }).click()

    const toast = page.locator('[data-sonner-toast]').first()
    await expect(toast).toBeVisible()
    expect(await backgroundAlpha(toast)).toBeLessThan(1)
  })
})
