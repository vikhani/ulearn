import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse } from '@/test/courses'
import { compilationFixture } from '@/test/compilations'
import {
  compilationQueryKey,
  compilationsQueryKey,
  useAddCompilationCourse,
  useCompilation,
  useCompilations,
  useCreateCompilation,
  useDeleteCompilation,
  useRemoveCompilationCourse,
  useReorderCompilationCourses,
  useUpdateCompilation,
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

describe('compilations api', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('lists the owner compilations', async () => {
    fetchMock.mockResolvedValue(jsonResponse([compilationFixture()]))
    const { result } = renderHook(() => useCompilations(), {
      wrapper: wrapper(createClient()),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toHaveLength(1)
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/compilations'),
      expect.anything(),
    )
  })

  it('loads one compilation and stays idle without an id', async () => {
    fetchMock.mockResolvedValue(jsonResponse(compilationFixture()))
    const loaded = renderHook(() => useCompilation('comp1'), {
      wrapper: wrapper(createClient()),
    })
    await waitFor(() => expect(loaded.result.current.isSuccess).toBe(true))
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/compilations/comp1'),
      expect.anything(),
    )

    fetchMock.mockClear()
    renderHook(() => useCompilation(undefined), {
      wrapper: wrapper(createClient()),
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('creates a compilation and refreshes the list', async () => {
    const client = createClient()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    fetchMock.mockResolvedValue(jsonResponse(compilationFixture()))
    const { result } = renderHook(() => useCreateCompilation(), {
      wrapper: wrapper(client),
    })

    await act(async () => {
      await result.current.mutateAsync('My compilation')
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/compilations'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ title: 'My compilation' }),
      }),
    )
    expect(invalidate).toHaveBeenCalledWith({ queryKey: compilationsQueryKey })
    expect(client.getQueryData(compilationQueryKey('comp1'))).toMatchObject({
      title: 'My compilation',
    })
  })

  it('renames a compilation with PATCH', async () => {
    const client = createClient()
    fetchMock.mockResolvedValue(
      jsonResponse(compilationFixture({ title: 'Renamed' })),
    )
    const { result } = renderHook(() => useUpdateCompilation('comp1'), {
      wrapper: wrapper(client),
    })

    await act(async () => {
      await result.current.mutateAsync({ title: 'Renamed' })
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/compilations/comp1'),
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ title: 'Renamed' }),
      }),
    )
    expect(client.getQueryData(compilationQueryKey('comp1'))).toMatchObject({
      title: 'Renamed',
    })
  })

  it('deletes a compilation and drops its cache', async () => {
    const client = createClient()
    const remove = vi.spyOn(client, 'removeQueries')
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    const { result } = renderHook(() => useDeleteCompilation(), {
      wrapper: wrapper(client),
    })

    await act(async () => {
      await result.current.mutateAsync('comp1')
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/compilations/comp1'),
      expect.objectContaining({ method: 'DELETE' }),
    )
    expect(remove).toHaveBeenCalledWith({
      queryKey: compilationQueryKey('comp1'),
    })
  })

  it('adds a member with POST and caches the updated compilation', async () => {
    const client = createClient()
    fetchMock.mockResolvedValue(jsonResponse(compilationFixture()))
    const { result } = renderHook(() => useAddCompilationCourse('comp1'), {
      wrapper: wrapper(client),
    })

    await act(async () => {
      await result.current.mutateAsync('c2')
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/compilations/comp1/courses'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ courseId: 'c2' }),
      }),
    )
    expect(client.getQueryData(compilationQueryKey('comp1'))).toMatchObject({
      id: 'comp1',
    })
  })

  it('removes a member with DELETE', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(compilationFixture({ courses: [] })),
    )
    const { result } = renderHook(() => useRemoveCompilationCourse('comp1'), {
      wrapper: wrapper(createClient()),
    })

    await act(async () => {
      await result.current.mutateAsync('c1')
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/compilations/comp1/courses/c1'),
      expect.objectContaining({ method: 'DELETE' }),
    )
  })

  it('reorders members with PUT', async () => {
    fetchMock.mockResolvedValue(jsonResponse(compilationFixture()))
    const { result } = renderHook(() => useReorderCompilationCourses('comp1'), {
      wrapper: wrapper(createClient()),
    })

    await act(async () => {
      await result.current.mutateAsync(['c2', 'c1'])
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/compilations/comp1/courses/order'),
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ courseIds: ['c2', 'c1'] }),
      }),
    )
  })
})
