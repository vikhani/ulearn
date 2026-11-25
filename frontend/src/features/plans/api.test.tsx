import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, problemResponse } from '@/test/courses'
import { goalFixture, studyPlanFixture } from '@/test/plans'
import {
  goalQueryKey,
  planQueryKey,
  plansQueryKey,
  useCreatePlan,
  useDeleteGoal,
  useDeletePlan,
  useGoal,
  usePlan,
  usePlans,
  useSetGoal,
  useUpdatePlan,
} from './api'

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

describe('plans api', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('loads a goal and maps a 404 to null', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(goalFixture()))
    const { result } = renderHook(() => useGoal('c1'), {
      wrapper: wrapper(createClient()),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/courses/c1/goal'),
      expect.anything(),
    )
    expect(result.current.data?.targetType).toBe('DATE')

    fetchMock.mockResolvedValueOnce(problemResponse(404, 'Goal not found'))
    const empty = renderHook(() => useGoal('c1'), {
      wrapper: wrapper(createClient()),
    })
    await waitFor(() => expect(empty.result.current.isSuccess).toBe(true))
    expect(empty.result.current.data).toBeNull()
  })

  it('stays idle without a course id', () => {
    renderHook(() => useGoal(undefined), { wrapper: wrapper(createClient()) })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('saves a goal with PUT and caches the result', async () => {
    const client = createClient()
    fetchMock.mockResolvedValue(jsonResponse(goalFixture()))
    const { result } = renderHook(() => useSetGoal('c1'), {
      wrapper: wrapper(client),
    })

    await act(async () => {
      await result.current.mutateAsync({
        targetType: 'PERCENT',
        targetPercent: 75,
      })
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/courses/c1/goal'),
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ targetType: 'PERCENT', targetPercent: 75 }),
      }),
    )
    expect(client.getQueryData(goalQueryKey('c1'))).toMatchObject({
      targetType: 'DATE',
    })
  })

  it('clears a goal with DELETE and caches null', async () => {
    const client = createClient()
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    const { result } = renderHook(() => useDeleteGoal('c1'), {
      wrapper: wrapper(client),
    })

    await act(async () => {
      await result.current.mutateAsync()
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/courses/c1/goal'),
      expect.objectContaining({ method: 'DELETE' }),
    )
    expect(client.getQueryData(goalQueryKey('c1'))).toBeNull()
  })

  it('lists the owner plans', async () => {
    fetchMock.mockResolvedValue(jsonResponse([studyPlanFixture()]))
    const { result } = renderHook(() => usePlans(), {
      wrapper: wrapper(createClient()),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toHaveLength(1)
  })

  it('loads a plan and maps a 404 to null', async () => {
    fetchMock.mockResolvedValueOnce(problemResponse(404, 'Plan not found'))
    const { result } = renderHook(() => usePlan('c1'), {
      wrapper: wrapper(createClient()),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toBeNull()
  })

  it('creates a plan with POST and refreshes the plan list', async () => {
    const client = createClient()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    fetchMock.mockResolvedValue(jsonResponse(studyPlanFixture()))
    const { result } = renderHook(() => useCreatePlan('c1'), {
      wrapper: wrapper(client),
    })

    await act(async () => {
      await result.current.mutateAsync({
        targetDate: '2099-01-01',
        weeklyCommitment: 2,
      })
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/courses/c1/plan'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          targetDate: '2099-01-01',
          weeklyCommitment: 2,
        }),
      }),
    )
    expect(invalidate).toHaveBeenCalledWith({ queryKey: plansQueryKey })
    expect(client.getQueryData(planQueryKey('c1'))).toMatchObject({
      weeklyCommitment: 2,
    })
  })

  it('updates a plan with PATCH', async () => {
    const client = createClient()
    fetchMock.mockResolvedValue(jsonResponse(studyPlanFixture()))
    const { result } = renderHook(() => useUpdatePlan('c1'), {
      wrapper: wrapper(client),
    })

    await act(async () => {
      await result.current.mutateAsync({
        targetDate: '2099-02-01',
        weeklyCommitment: 3,
      })
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/courses/c1/plan'),
      expect.objectContaining({ method: 'PATCH' }),
    )
  })

  it('deletes a plan with DELETE and caches null', async () => {
    const client = createClient()
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    const { result } = renderHook(() => useDeletePlan('c1'), {
      wrapper: wrapper(client),
    })

    await act(async () => {
      await result.current.mutateAsync()
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/courses/c1/plan'),
      expect.objectContaining({ method: 'DELETE' }),
    )
    expect(client.getQueryData(planQueryKey('c1'))).toBeNull()
  })
})
