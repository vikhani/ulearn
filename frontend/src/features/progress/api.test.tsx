import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { courseProgressFixture, lessonProgressFixture } from '@/test/progress'
import { jsonResponse } from '@/test/courses'
import { progressQueryKey, useCourseProgress, useHeartbeat } from './api'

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

describe('progress api', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('loads the course progress from the course-scoped endpoint', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(courseProgressFixture({ completedLessons: 2 })),
    )

    const { result } = renderHook(() => useCourseProgress('c1'), {
      wrapper: wrapper(createClient()),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/courses/c1/progress'),
      expect.anything(),
    )
    expect(result.current.data?.completedLessons).toBe(2)
  })

  it('stays idle without a course id', () => {
    renderHook(() => useCourseProgress(undefined), {
      wrapper: wrapper(createClient()),
    })

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('posts a heartbeat and invalidates the progress query', async () => {
    const client = createClient()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    fetchMock.mockResolvedValue(
      jsonResponse(
        lessonProgressFixture({ completed: true, state: 'COMPLETE' }),
      ),
    )

    const { result } = renderHook(() => useHeartbeat('c1'), {
      wrapper: wrapper(client),
    })

    await act(async () => {
      await result.current.mutateAsync({ lessonId: 'l1', watchedSeconds: 95 })
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/courses/c1/lessons/l1/heartbeat'),
      expect.objectContaining({ method: 'POST' }),
    )
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: progressQueryKey('c1'),
    })
  })
})
