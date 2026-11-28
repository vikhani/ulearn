import type { APIRequestContext } from '@playwright/test'
import { apiBaseUrl, ownerAuthHeaders } from './api'

/** Playlists served by the backend's `stub` profile (see docs/api/catalog.md). */
export const FIXTURE_PLAYLIST_URL =
  'https://www.youtube.com/playlist?list=PLstubStudy01'
export const PRACTICE_PLAYLIST_URL =
  'https://www.youtube.com/playlist?list=PLstubStudy02'
export const DEEP_PLAYLIST_URL =
  'https://www.youtube.com/playlist?list=PLstubDeep01'

export type SeededLesson = {
  id: string
  position: number
  title: string
  durationSeconds: number
}

export type SeededCourse = {
  id: string
  playlistId: string
  name: string
  playlistTitle: string
  lessons: SeededLesson[]
}

/** Adds a stub-fixture playlist through the API and returns the created course. */
export async function seedCourse(
  request: APIRequestContext,
  playlistUrl: string,
): Promise<SeededCourse> {
  const response = await request.post(`${apiBaseUrl()}/api/courses`, {
    headers: { ...ownerAuthHeaders(), 'Content-Type': 'application/json' },
    data: { url: playlistUrl },
  })
  if (response.status() !== 201) {
    throw new Error(
      `Could not seed a course from ${playlistUrl} (${response.status()})`,
    )
  }
  return (await response.json()) as SeededCourse
}

/**
 * Clears every manual mark in a course through the API, returning its lessons to their automatic
 * state. Progress rows outlive a course, so specs that assert from a clean summary reset them.
 */
export async function resetManualProgress(
  request: APIRequestContext,
  course: SeededCourse,
): Promise<void> {
  for (const lesson of course.lessons) {
    const response = await request.delete(
      `${apiBaseUrl()}/api/courses/${course.id}/lessons/${lesson.id}/progress`,
      { headers: ownerAuthHeaders() },
    )
    if (!response.ok()) {
      throw new Error(
        `Could not reset progress for lesson ${lesson.id} (${response.status()})`,
      )
    }
  }
}

/** Records a manual completion mark for one lesson through the progress API. */
export async function markLessonComplete(
  request: APIRequestContext,
  courseId: string,
  lessonId: string,
): Promise<void> {
  const response = await request.put(
    `${apiBaseUrl()}/api/courses/${courseId}/lessons/${lessonId}/progress`,
    {
      headers: { ...ownerAuthHeaders(), 'Content-Type': 'application/json' },
      data: { completed: true },
    },
  )
  if (!response.ok()) {
    throw new Error(
      `Could not mark lesson ${lessonId} complete (${response.status()})`,
    )
  }
}

/**
 * Removes every course owned by the bootstrap user. The app is single-user, so specs that assert
 * over the whole course list start from a known empty state.
 */
export async function removeAllCourses(request: APIRequestContext) {
  const response = await request.get(`${apiBaseUrl()}/api/courses`, {
    headers: ownerAuthHeaders(),
  })
  if (!response.ok()) {
    throw new Error(
      `Could not list courses (${response.status()}); is the backend running?`,
    )
  }

  const courses = (await response.json()) as { id: string }[]
  for (const course of courses) {
    await request.delete(`${apiBaseUrl()}/api/courses/${course.id}`, {
      headers: ownerAuthHeaders(),
    })
  }
}
