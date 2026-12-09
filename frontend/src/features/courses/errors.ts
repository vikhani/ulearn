import { ApiError } from '@/shared/api/client'

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
])
const PLAYLIST_ID = /^[A-Za-z0-9_-]{10,64}$/

export const INVALID_PLAYLIST_URL = "That isn't a YouTube playlist URL"
export const DUPLICATE_COURSE = 'You already added this playlist'
export const UNAVAILABLE_PLAYLIST = 'This playlist is unavailable'
export const BUSY_PLAYLIST = 'YouTube is busy, try again later'
export const GENERIC_ADD_FAILURE = "Couldn't add the course. Try again."
export const COURSE_GONE = 'This course no longer exists.'
export const GENERIC_RESYNC_FAILURE = "Couldn't re-sync the course. Try again."

/** Mirrors the server's playlist URL rule so obvious mistakes fail before a request. */
export function isPlaylistUrl(value: string): boolean {
  try {
    const url = new URL(value.trim())
    if (!YOUTUBE_HOSTS.has(url.hostname.toLowerCase())) return false
    const playlistId = url.searchParams.get('list')
    return playlistId !== null && PLAYLIST_ID.test(playlistId)
  } catch {
    return false
  }
}

export type AddCourseFailure =
  { kind: 'field'; message: string } | { kind: 'toast'; message: string }

/** Maps an add-course failure to the field error or toast specified by FLOW-2. */
export function addCourseFailure(error: unknown): AddCourseFailure {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 400:
        return { kind: 'field', message: INVALID_PLAYLIST_URL }
      case 409:
        return { kind: 'field', message: DUPLICATE_COURSE }
      case 422:
        return { kind: 'field', message: UNAVAILABLE_PLAYLIST }
      case 503:
        return { kind: 'toast', message: BUSY_PLAYLIST }
    }
  }
  return { kind: 'toast', message: GENERIC_ADD_FAILURE }
}

/** Maps a re-sync failure to the toast text specified by FLOW-8. */
export function resyncCourseFailure(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 422) return UNAVAILABLE_PLAYLIST
    if (error.status === 503) return BUSY_PLAYLIST
    if (error.status === 404) return COURSE_GONE
  }
  return GENERIC_RESYNC_FAILURE
}
