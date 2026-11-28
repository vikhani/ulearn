import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { courseProgressFixture, lessonProgressFixture } from '@/test/progress'
import { jsonResponse } from '@/test/courses'
import {
  progressQueryKey,
  useCourseProgress,
  useClearLessonMark,
  useHeartbeat,
  useMarkLesson,
} from './api'
import type { CourseProgress } from './types'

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

  it('marks a lesson complete with PUT and updates the cached progress', async () => {
    const client = createClient()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const marked = lessonProgressFixture({
      lessonId: 'l1',
      completed: true,
      state: 'COMPLETE',
      manualOverride: true,
    })
    fetchMock.mockResolvedValue(jsonResponse(marked))
    client.setQueryData(progressQueryKey('c1'), courseProgressFixture())

    const { result } = renderHook(() => useMarkLesson('c1'), {
      wrapper: wrapper(client),
    })

    await act(async () => {
      await result.current.mutateAsync({ lessonId: 'l1', completed: true })
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/courses/c1/lessons/l1/progress'),
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ completed: true }),
      }),
    )
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: progressQueryKey('c1'),
    })

    const cached = client.getQueryData<CourseProgress>(progressQueryKey('c1'))
    expect(cached?.completedLessons).toBe(1)
    expect(cached?.progressPercent).toBeCloseTo(100 / 3)
    expect(cached?.lessons[0]).toEqual(marked)
  })

  it('marks a lesson not complete with PUT', async () => {
    const client = createClient()
    fetchMock.mockResolvedValue(
      jsonResponse(
        lessonProgressFixture({
          lessonId: 'l1',
          completed: false,
          manualOverride: true,
        }),
      ),
    )

    const { result } = renderHook(() => useMarkLesson('c1'), {
      wrapper: wrapper(client),
    })

    await act(async () => {
      await result.current.mutateAsync({ lessonId: 'l1', completed: false })
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/courses/c1/lessons/l1/progress'),
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ completed: false }),
      }),
    )
  })

  it('clears a manual mark with DELETE and returns the lesson to automatic state', async () => {
    const client = createClient()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const cleared = lessonProgressFixture({ lessonId: 'l1' })
    fetchMock.mockResolvedValue(jsonResponse(cleared))
    client.setQueryData(
      progressQueryKey('c1'),
      courseProgressFixture({
        completedLessons: 1,
        progressPercent: 100 / 3,
        lessons: [
          lessonProgressFixture({
            lessonId: 'l1',
            completed: true,
            state: 'COMPLETE',
            manualOverride: true,
          }),
        ],
      }),
    )

    const { result } = renderHook(() => useClearLessonMark('c1'), {
      wrapper: wrapper(client),
    })

    await act(async () => {
      await result.current.mutateAsync('l1')
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/courses/c1/lessons/l1/progress'),
      expect.objectContaining({ method: 'DELETE' }),
    )
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: progressQueryKey('c1'),
    })

    const cached = client.getQueryData<CourseProgress>(progressQueryKey('c1'))
    expect(cached?.completedLessons).toBe(0)
    expect(cached?.progressPercent).toBe(0)
    expect(cached?.lessons[0]).toEqual(cleared)
  })
})
