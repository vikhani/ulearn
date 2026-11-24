import { expect, test } from '@playwright/test'

const username = process.env.BOOTSTRAP_USERNAME ?? 'admin'
const password = process.env.BOOTSTRAP_PASSWORD ?? 'change-me'

test('guards the app, signs in, survives a reload, and signs out', async ({
  page,
}) => {
  await page.goto('/courses')
  await expect(page).toHaveURL(/\/login$/)

  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()

  await expect(page).toHaveURL(/\/courses$/)
  await expect(page.getByRole('heading', { name: 'Courses' })).toBeVisible()
  expect(
    await page.evaluate(() => sessionStorage.getItem('ulearn.auth')),
  ).toContain(username)

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Courses' })).toBeVisible()

  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/login$/)
  expect(
    await page.evaluate(() => sessionStorage.getItem('ulearn.auth')),
  ).toBeNull()
})