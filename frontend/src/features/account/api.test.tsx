import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AUTH_STORAGE_KEY, clearAuth, setAuth } from '@/shared/auth/store'
import {
  accountQueryKey,
  useAccount,
  useChangePassword,
  useUpdateProfile,
} from './api'

const fetchMock = vi.fn()

function jsonResponse(body: unknown, status = 200) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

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

describe('account api', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    clearAuth()
    sessionStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    clearAuth()
  })

  it('loads the current account profile', async () => {
    setAuth('admin', 'secret', 'user-1')
    fetchMock.mockResolvedValue(
      jsonResponse({ id: 'user-1', username: 'admin', displayName: 'Admin' }),
    )
    const client = createClient()

    const { result } = renderHook(() => useAccount(), { wrapper: wrapper(client) })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual({
      id: 'user-1',
      username: 'admin',
      displayName: 'Admin',
    })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/account',
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('updates the display name and refreshes the cache', async () => {
    setAuth('admin', 'secret', 'user-1')
    fetchMock.mockResolvedValue(
      jsonResponse({ id: 'user-1', username: 'admin', displayName: 'Alice' }),
    )
    const client = createClient()
    const { result } = renderHook(() => useUpdateProfile(), {
      wrapper: wrapper(client),
    })

    await act(async () => {
      await result.current.mutateAsync('Alice')
    })

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/account',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ displayName: 'Alice' }),
      }),
    )
    expect(client.getQueryData(accountQueryKey)).toEqual({
      id: 'user-1',
      username: 'admin',
      displayName: 'Alice',
    })
  })

  it('changes the password and refreshes stored credentials', async () => {
    setAuth('admin', 'old-secret', 'user-1')
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }))
    const client = createClient()
    const { result } = renderHook(() => useChangePassword(), {
      wrapper: wrapper(client),
    })

    await act(async () => {
      await result.current.mutateAsync({
        currentPassword: 'old-secret',
        newPassword: 'new-secret-1',
      })
    })

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/account/password',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({
          currentPassword: 'old-secret',
          newPassword: 'new-secret-1',
        }),
      }),
    )
    const stored = JSON.parse(sessionStorage.getItem(AUTH_STORAGE_KEY)!)
    expect(stored.header).toBe(`Basic ${btoa('admin:new-secret-1')}`)
    expect(stored.username).toBe('admin')
  })
})
