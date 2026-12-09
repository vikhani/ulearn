import { describe, expect, it } from 'vitest'
import { ApiError } from '@/shared/api/client'
import {
  addCourseFailure,
  BUSY_PLAYLIST,
  COURSE_GONE,
  DUPLICATE_COURSE,
  GENERIC_ADD_FAILURE,
  GENERIC_RESYNC_FAILURE,
  INVALID_PLAYLIST_URL,
  isPlaylistUrl,
  resyncCourseFailure,
  UNAVAILABLE_PLAYLIST,
} from './errors'

describe('isPlaylistUrl', () => {
  it('accepts YouTube playlist URLs on every supported host', () => {
    const id = 'PLabcdefghijklmnop'
    expect(isPlaylistUrl(`https://www.youtube.com/playlist?list=${id}`)).toBe(
      true,
    )
    expect(isPlaylistUrl(`https://youtube.com/watch?v=abc&list=${id}`)).toBe(
      true,
    )
    expect(isPlaylistUrl(`https://m.youtube.com/playlist?list=${id}`)).toBe(
      true,
    )
  })

  it('rejects non-YouTube hosts, single videos, and malformed ids', () => {
    expect(
      isPlaylistUrl('https://example.com/playlist?list=PLabcdefghijklmnop'),
    ).toBe(false)
    expect(isPlaylistUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(
      false,
    )
    expect(isPlaylistUrl('https://www.youtube.com/playlist?list=short')).toBe(
      false,
    )
    expect(isPlaylistUrl('not a url')).toBe(false)
  })
})

describe('addCourseFailure', () => {
  it.each([
    { status: 400, message: INVALID_PLAYLIST_URL },
    { status: 409, message: DUPLICATE_COURSE },
    { status: 422, message: UNAVAILABLE_PLAYLIST },
  ])('maps status $status to an inline field error', ({ status, message }) => {
    expect(addCourseFailure(new ApiError(status, 'Failed'))).toEqual({
      kind: 'field',
      message,
    })
  })

  it('maps 503 to the busy toast', () => {
    expect(addCourseFailure(new ApiError(503, 'Unavailable'))).toEqual({
      kind: 'toast',
      message: BUSY_PLAYLIST,
    })
  })

  it('falls back to a generic toast for unexpected failures', () => {
    expect(addCourseFailure(new ApiError(500, 'Server error'))).toEqual({
      kind: 'toast',
      message: GENERIC_ADD_FAILURE,
    })
    expect(addCourseFailure(new Error('offline'))).toEqual({
      kind: 'toast',
      message: GENERIC_ADD_FAILURE,
    })
  })
})

describe('resyncCourseFailure', () => {
  it('maps 422 to the unavailable-playlist toast', () => {
    expect(resyncCourseFailure(new ApiError(422, 'Playlist unavailable'))).toBe(
      UNAVAILABLE_PLAYLIST,
    )
  })

  it('maps 503 to the retriable busy toast', () => {
    expect(resyncCourseFailure(new ApiError(503, 'Unavailable'))).toBe(
      BUSY_PLAYLIST,
    )
  })

  it('maps 404 to the course-gone toast', () => {
    expect(resyncCourseFailure(new ApiError(404, 'Course not found'))).toBe(
      COURSE_GONE,
    )
  })

  it('falls back to a generic toast for unexpected failures', () => {
    expect(resyncCourseFailure(new ApiError(500, 'Server error'))).toBe(
      GENERIC_RESYNC_FAILURE,
    )
    expect(resyncCourseFailure(new Error('offline'))).toBe(
      GENERIC_RESYNC_FAILURE,
    )
  })
})
