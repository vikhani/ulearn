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
})
