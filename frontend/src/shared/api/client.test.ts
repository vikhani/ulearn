import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAuth, setAuth } from '@/shared/auth/store'
import { api, ApiError } from './client'

const fetchMock = vi.fn()

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function problemResponse(body: unknown, status: number, statusText = '') {
  return new Response(JSON.stringify(body), {
    status,
    statusText,
    headers: { 'Content-Type': 'application/problem+json' },
  })
}

describe('api client', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    clearAuth()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('parses a JSON response and sends no auth header when signed out', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: 'u1', username: 'admin' }))

    const result = await api.get<{ id: string }>('/api/account')

    expect(result).toEqual({ id: 'u1', username: 'admin' })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toMatch(/\/api\/account$/)
    expect((init.headers as Headers).get('Authorization')).toBeNull()
  })

  it('attaches the Basic auth header from the auth store', async () => {
    setAuth('admin', 'secret')
    fetchMock.mockResolvedValue(jsonResponse({ ok: true }))

    await api.get('/api/account')

    const [, init] = fetchMock.mock.calls[0]
    expect((init.headers as Headers).get('Authorization')).toBe(
      `Basic ${btoa('admin:secret')}`,
    )
  })

  it('serializes JSON bodies for writes', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: 'c1' }))

    await api.post('/api/courses', { url: 'https://youtube.com/playlist' })

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toMatch(/\/api\/courses$/)
    expect(init.method).toBe('POST')
    expect((init.headers as Headers).get('Content-Type')).toBe(
      'application/json',
    )
    expect(init.body).toBe('{"url":"https://youtube.com/playlist"}')
  })

  it('supports put, patch, and delete without a body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    await api.put('/api/courses/1', { title: 't' })
    await api.patch('/api/courses/1', { title: 't2' })
    await api.delete('/api/courses/1')

    expect(fetchMock.mock.calls.map((call) => call[1].method)).toEqual([
      'PUT',
      'PATCH',
      'DELETE',
    ])
    expect(fetchMock.mock.calls[2][1].body).toBeUndefined()
  })

  it('returns undefined for 204 responses', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    await expect(api.delete('/api/courses/1')).resolves.toBeUndefined()
  })

  it('returns undefined for an empty success body', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 200 }))

    await expect(api.get('/api/empty')).resolves.toBeUndefined()
  })

  it('maps problem+json errors to ApiError', async () => {
    fetchMock.mockResolvedValue(
      problemResponse(
        {
          status: 401,
          title: 'Unauthorized',
          detail: 'Authentication is required',
        },
        401,
      ),
    )

    const error = (await api
      .get('/api/account')
      .catch((thrown) => thrown)) as ApiError

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 401,
      title: 'Unauthorized',
      detail: 'Authentication is required',
      message: 'Authentication is required',
    })
  })

  it('falls back to the status text for non-JSON error bodies', async () => {
    fetchMock.mockResolvedValue(
      new Response('<html>oops</html>', {
        status: 500,
        statusText: 'Internal Server Error',
      }),
    )

    const error = (await api
      .get('/api/boom')
      .catch((thrown) => thrown)) as ApiError

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 500,
      title: 'Internal Server Error',
      message: 'Internal Server Error',
    })
    expect(error.detail).toBeUndefined()
  })

  it('falls back to a generated title for empty error bodies', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 400 }))

    const error = (await api
      .get('/api/boom')
      .catch((thrown) => thrown)) as ApiError

    expect(error).toMatchObject({
      status: 400,
      title: 'Request failed with status 400',
    })
  })

  it('uses a valid problem title and detail independently', async () => {
    fetchMock.mockResolvedValue(
      problemResponse(
        { status: 422, detail: 'Invalid playlist' },
        422,
        'Unprocessable Content',
      ),
    )

    const error = (await api
      .post('/api/courses', {})
      .catch((thrown) => thrown)) as ApiError

    expect(error).toMatchObject({ title: 'Unprocessable Content' })
    expect(error.detail).toBe('Invalid playlist')
    expect(error.message).toBe('Invalid playlist')
  })

  it('propagates network failures', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(api.get('/api/account')).rejects.toThrow('Failed to fetch')
  })
})
