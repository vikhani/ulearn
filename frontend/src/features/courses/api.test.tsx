import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { courseFixture, jsonResponse } from '@/test/courses'
import { coursesQueryKey, useResyncCourse } from './api'

const fetchMock = vi.fn()

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
}

function wrapper(client: QueryClient) {
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
}

describe('courses api', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('posts to the resync endpoint and invalidates the course queries', async () => {
    const client = createClient()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    fetchMock.mockResolvedValue(jsonResponse(courseFixture({ lessonCount: 4 })))

    const { result } = renderHook(() => useResyncCourse('c1'), {
      wrapper: wrapper(client),
    })

    await act(async () => {
      await result.current.mutateAsync(undefined)
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/courses/c1/resync'),
      expect.objectContaining({ method: 'POST' }),
    )
    expect(invalidate).toHaveBeenCalledWith({ queryKey: coursesQueryKey })
  })
})
