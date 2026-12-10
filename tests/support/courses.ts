import type { APIRequestContext } from '@playwright/test'
import { apiBaseUrl, ownerAuthHeaders } from './api'
import { queryDb } from './db'

/** Playlists served by the backend's `stub` profile (see docs/api/catalog.md). */
export const FIXTURE_PLAYLIST_URL =
  'https://www.youtube.com/playlist?list=PLstubStudy01'
export const FIXTURE_PLAYLIST_ID = 'PLstubStudy01'
export const PRACTICE_PLAYLIST_URL =
  'https://www.youtube.com/playlist?list=PLstubStudy02'
export const DEEP_PLAYLIST_URL =
  'https://www.youtube.com/playlist?list=PLstubDeep01'

export const FIXTURE_PLAYLIST_ORIGINAL_VIDEOS = [
  { videoId: 'stubVideo001', title: 'Welcome to the course', durationSeconds: 95 },
  { videoId: 'stubVideo002', title: 'Setting up your environment', durationSeconds: 140 },
  { videoId: 'stubVideo003', title: 'Your first lesson', durationSeconds: 65 },
] as const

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

export type StubVideo = {
  videoId: string
  title: string
  durationSeconds: number
}

/** Appends a video to a stub fixture playlist (stub profile only). */
export async function addStubPlaylistVideo(
  request: APIRequestContext,
  playlistId: string,
  video: StubVideo,
): Promise<void> {
  const response = await request.post(
    `${apiBaseUrl()}/api/stub/playlists/${playlistId}/videos`,
    {
      headers: { ...ownerAuthHeaders(), 'Content-Type': 'application/json' },
      data: video,
    },
  )
  if (response.status() !== 201) {
    throw new Error(
      `Could not add stub video ${video.videoId} to ${playlistId} (${response.status()})`,
    )
  }
}

/** Removes a video from a stub fixture playlist, ignoring a missing video. */
export async function removeStubPlaylistVideo(
  request: APIRequestContext,
  playlistId: string,
  videoId: string,
): Promise<void> {
  const response = await request.delete(
    `${apiBaseUrl()}/api/stub/playlists/${playlistId}/videos/${encodeURIComponent(videoId)}`,
    { headers: ownerAuthHeaders() },
  )
  if (response.status() !== 204 && response.status() !== 404) {
    throw new Error(
      `Could not remove stub video ${videoId} from ${playlistId} (${response.status()})`,
    )
  }
}

/** Restores the study fixture playlist to its original three-video state. */
export async function resetFixturePlaylist(
  request: APIRequestContext,
  playlistId: string = FIXTURE_PLAYLIST_ID,
): Promise<void> {
  // Remove any videos not in the original fixture, then ensure originals exist.
  // The stub returns 404 for missing deletes, which we ignore.
  const knownExtraIds = ['stubVideo004', 'stubVideo005']
  for (const id of knownExtraIds) {
    await removeStubPlaylistVideo(request, playlistId, id)
  }
  // Remove and re-add originals to restore order/presence deterministically.
  for (const video of FIXTURE_PLAYLIST_ORIGINAL_VIDEOS) {
    await removeStubPlaylistVideo(request, playlistId, video.videoId)
  }
  for (const video of FIXTURE_PLAYLIST_ORIGINAL_VIDEOS) {
    await addStubPlaylistVideo(request, playlistId, video)
  }
}

/**
 * Hard-deletes a Playlist snapshot and the Courses that reference it, so the next add re-resolves
 * the playlist from the stub fixture. The snapshot is global and, by design, never shrinks: a video
 * dropped by a re-sync stays as an unavailable Lesson (ADR-0004), and progress rows are keyed to
 * those Lessons (ADR-0001). Specs that mutate a fixture playlist therefore reset its snapshot to
 * start from a clean, deterministic lesson list and progress summary. Deleting the Playlist
 * cascades to its Lessons and their progress rows.
 */
export async function resetPlaylistSnapshot(playlistId: string): Promise<void> {
  await queryDb(
    'DELETE FROM courses WHERE playlist_id = (SELECT id FROM playlists WHERE youtube_playlist_id = $1)',
    [playlistId],
  )
  await queryDb('DELETE FROM playlists WHERE youtube_playlist_id = $1', [playlistId])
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
