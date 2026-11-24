export type StoredAuth = {
  username: string
  header: string
}

export const AUTH_STORAGE_KEY = 'ulearn.auth'

let current: StoredAuth | null = null

/** Base64-encodes credentials without breaking on non-ASCII characters. */
export function encodeBasicAuth(username: string, password: string): string {
  const bytes = new TextEncoder().encode(`${username}:${password}`)
  let binary = ''
  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }
  return `Basic ${btoa(binary)}`
}

function readStoredAuth(): StoredAuth | null {
  try {
    const raw = sessionStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'username' in parsed &&
      'header' in parsed &&
      typeof parsed.username === 'string' &&
      typeof parsed.header === 'string'
    ) {
      return { username: parsed.username, header: parsed.header }
    }
  } catch {
    // An unavailable or corrupted store simply means "signed out".
  }
  return null
}

export function getAuth(): StoredAuth | null {
  current ??= readStoredAuth()
  return current
}

export function getAuthHeader(): string | null {
  return getAuth()?.header ?? null
}

/** Stores Basic credentials for the current tab session. */
export function setAuth(username: string, password: string): StoredAuth {
  const auth = { username, header: encodeBasicAuth(username, password) }
  current = auth
  try {
    sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth))
  } catch {
    // sessionStorage can be unavailable (private mode); in-memory auth still works.
  }
  return auth
}

export function clearAuth(): void {
  current = null
  try {
    sessionStorage.removeItem(AUTH_STORAGE_KEY)
  } catch {
    // Nothing to clear when storage is unavailable.
  }
}
