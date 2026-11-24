import { describe, expect, it } from 'vitest'
import { ApiError } from '@/shared/api/client'
import {
  addCourseFailure,
  BUSY_PLAYLIST,
  DUPLICATE_COURSE,
  GENERIC_ADD_FAILURE,
  INVALID_PLAYLIST_URL,
  isPlaylistUrl,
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
