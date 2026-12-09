import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse } from '@/test/courses'
import {
  preferencesQueryKey,
  usePreferences,
  useUpdatePreferences,
} from './api'
import type { Preferences } from './types'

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

const PREFERENCES: Preferences = {
  theme: 'DARK',
  defaultCourseVisibility: 'SHARED',
}

describe('preferences api', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('loads the owner preferences', async () => {
    fetchMock.mockResolvedValue(jsonResponse(PREFERENCES))

    const { result } = renderHook(() => usePreferences(), {
      wrapper: wrapper(createClient()),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(PREFERENCES)
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/preferences'),
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('saves preferences and updates the cached query', async () => {
    const client = createClient()
    const setQueryData = vi.spyOn(client, 'setQueryData')
    fetchMock.mockResolvedValue(jsonResponse(PREFERENCES))

    const { result } = renderHook(() => useUpdatePreferences(), {
      wrapper: wrapper(client),
    })

    await act(async () => {
      await result.current.mutateAsync(PREFERENCES)
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/preferences'),
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify(PREFERENCES),
      }),
    )
    expect(setQueryData).toHaveBeenCalledWith(preferencesQueryKey, PREFERENCES)
  })
})
