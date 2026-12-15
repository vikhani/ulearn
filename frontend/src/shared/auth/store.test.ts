import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const STORAGE_KEY = 'ulearn.auth'

async function loadStore() {
  return import('./store')
}

describe('auth store', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.resetModules()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('encodes Basic credentials as base64', async () => {
    const { encodeBasicAuth } = await loadStore()

    expect(encodeBasicAuth('admin', 'change-me')).toBe(
      `Basic ${btoa('admin:change-me')}`,
    )
  })

  it('encodes non-ASCII credentials safely', async () => {
    const { encodeBasicAuth } = await loadStore()
    const header = encodeBasicAuth('usér', 'pä')

    const decoded = new TextDecoder().decode(
      Uint8Array.from(atob(header.slice('Basic '.length)), (c) =>
        c.charCodeAt(0),
      ),
    )
    expect(decoded).toBe('usér:pä')
  })

  it('starts signed out', async () => {
    const store = await loadStore()

    expect(store.getAuth()).toBeNull()
    expect(store.getAuthHeader()).toBeNull()
  })

  it('stores credentials in memory and sessionStorage', async () => {
    const store = await loadStore()

    const auth = store.setAuth('admin', 'secret')

    expect(auth.username).toBe('admin')
    expect(store.getAuth()).toEqual(auth)
    expect(store.getAuthHeader()).toBe(`Basic ${btoa('admin:secret')}`)
    expect(JSON.parse(sessionStorage.getItem(STORAGE_KEY)!)).toEqual(auth)
  })

  it('rehydrates credentials written by an earlier session', async () => {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ username: 'admin', header: 'Basic abc' }),
    )
    const store = await loadStore()

    expect(store.getAuth()).toEqual({ username: 'admin', header: 'Basic abc' })
  })

  it('ignores corrupted or malformed stored auth', async () => {
    for (const raw of [
      'not-json',
      'null',
      '"string"',
      JSON.stringify({ username: 1, header: 2 }),
    ]) {
      sessionStorage.setItem(STORAGE_KEY, raw)
      vi.resetModules()
      const store = await loadStore()
      expect(store.getAuth()).toBeNull()
    }
  })

  it('clears credentials from memory and storage', async () => {
    const store = await loadStore()
    store.setAuth('admin', 'secret')

    store.clearAuth()

    expect(store.getAuth()).toBeNull()
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('still works in memory when storage is unavailable', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const store = await loadStore()

    expect(store.getAuth()).toBeNull()
    store.setAuth('admin', 'secret')
    expect(store.getAuthHeader()).toBe(`Basic ${btoa('admin:secret')}`)
    store.clearAuth()
    expect(store.getAuth()).toBeNull()
  })

  it('replaces the stored password for the current session', async () => {
    const store = await loadStore()
    store.setAuth('admin', 'old-secret', 'user-1')

    const updated = store.updatePassword('new-secret-1')

    expect(updated.username).toBe('admin')
    expect(updated.id).toBe('user-1')
    expect(updated.header).toBe(`Basic ${btoa('admin:new-secret-1')}`)
    expect(store.getAuthHeader()).toBe(`Basic ${btoa('admin:new-secret-1')}`)
    expect(JSON.parse(sessionStorage.getItem(STORAGE_KEY)!)).toMatchObject({
      username: 'admin',
      id: 'user-1',
      header: `Basic ${btoa('admin:new-secret-1')}`,
    })
  })

  it('rejects password refresh when signed out', async () => {
    const store = await loadStore()
    expect(() => store.updatePassword('new-secret-1')).toThrow(
      'No authenticated session to update',
    )
  })
})

describe('auth session lifecycle', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.resetModules()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('signs in through GET /api/account and stores the identity', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ id: 'user-1', username: 'admin', displayName: null }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    )
    vi.stubGlobal('fetch', fetchMock)
    const store = await loadStore()

    const auth = await store.signIn('admin', 'secret')

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/account')
    expect(new Headers(init.headers).get('Authorization')).toBe(
      `Basic ${btoa('admin:secret')}`,
    )
    expect(auth).toEqual({
      id: 'user-1',
      username: 'admin',
      header: `Basic ${btoa('admin:secret')}`,
    })
    expect(store.getAuth()).toEqual(auth)
    expect(JSON.parse(sessionStorage.getItem(STORAGE_KEY)!)).toEqual(auth)
  })

  it('rejects invalid credentials without storing them', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(null, { status: 401 })),
    )
    const store = await loadStore()

    await expect(store.signIn('admin', 'wrong')).rejects.toBeInstanceOf(
      store.InvalidCredentialsError,
    )
    expect(store.getAuth()).toBeNull()
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('surfaces unexpected account failures and bad responses', async () => {
    const store = await loadStore()

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(null, { status: 500 })),
    )
    await expect(store.signIn('admin', 'secret')).rejects.toBeInstanceOf(
      store.AuthRequestError,
    )

    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response('{"unexpected":true}', { status: 200 }),
        ),
    )
    await expect(store.signIn('admin', 'secret')).rejects.toBeInstanceOf(
      store.AuthRequestError,
    )
  })

  it('propagates network failures from the account request', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
    const store = await loadStore()

    await expect(store.signIn('admin', 'secret')).rejects.toThrow('offline')
    expect(store.getAuth()).toBeNull()
  })

  it('restores a persisted session and signs out', async () => {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ id: 'user-1', username: 'admin', header: 'Basic abc' }),
    )
    const store = await loadStore()

    expect(store.restore()).toEqual({
      id: 'user-1',
      username: 'admin',
      header: 'Basic abc',
    })
    expect(store.getAuth()).not.toBeNull()

    store.signOut()

    expect(store.getAuth()).toBeNull()
    expect(store.getAuthHeader()).toBeNull()
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()
  })
})
