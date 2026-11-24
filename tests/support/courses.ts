import type { APIRequestContext } from '@playwright/test'
import { bootstrapCredentials } from './credentials'

/** Playlist served by the backend's `stub` profile (see docs/api/catalog.md). */
export const FIXTURE_PLAYLIST_ID = 'PLstubStudy01'
export const FIXTURE_PLAYLIST_URL = `https://www.youtube.com/playlist?list=${FIXTURE_PLAYLIST_ID}`

function apiBaseUrl() {
  return (process.env.VITE_API_BASE_URL ?? 'http://localhost:8080').replace(
    /\/+$/,
    '',
  )
}

function basicAuthHeader() {
  const { username, password } = bootstrapCredentials()
  return `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`
}

type CourseSummary = {
  id: string
  playlistId: string
}

/** Removes stub-fixture courses so a spec starts from a known list. */
export async function removeFixtureCourses(request: APIRequestContext) {
  const headers = { Authorization: basicAuthHeader() }
  const response = await request.get(`${apiBaseUrl()}/api/courses`, {
    headers,
  })
  if (!response.ok()) {
    throw new Error(
      `Could not list courses (${response.status()}); is the backend running?`,
    )
  }

  const courses = (await response.json()) as CourseSummary[]
  for (const course of courses) {
    if (course.playlistId === FIXTURE_PLAYLIST_ID) {
      await request.delete(`${apiBaseUrl()}/api/courses/${course.id}`, {
        headers,
      })
    }
  }
}
