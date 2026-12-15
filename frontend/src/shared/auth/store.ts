import { API_BASE_URL } from '@/shared/api/base'

export type StoredAuth = {
  id?: string
  username: string
  header: string
}

export type AccountIdentity = {
  id: string
  username: string
  displayName: string | null
}

export const AUTH_STORAGE_KEY = 'ulearn.auth'

/** The credentials were rejected by the account endpoint. */
export class InvalidCredentialsError extends Error {
  constructor() {
    super('Invalid username or password')
    this.name = 'InvalidCredentialsError'
  }
}

/** The account endpoint failed for a reason other than bad credentials. */
export class AuthRequestError extends Error {
  constructor(message = 'Could not sign in') {
    super(message)
    this.name = 'AuthRequestError'
  }
}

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

function isAccountIdentity(value: unknown): value is AccountIdentity {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    'username' in value &&
    'displayName' in value &&
    typeof value.id === 'string' &&
    typeof value.username === 'string' &&
    (typeof value.displayName === 'string' || value.displayName === null)
  )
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
      const auth: StoredAuth = {
        username: parsed.username,
        header: parsed.header,
      }
      if ('id' in parsed && typeof parsed.id === 'string') auth.id = parsed.id
      return auth
    }
  } catch {
    // An unavailable or corrupted store simply means "signed out".
  }
  return null
}

/** Rehydrates the session from sessionStorage; call once when the app boots. */
export function restore(): StoredAuth | null {
  current = readStoredAuth()
  return current
}

export function getAuth(): StoredAuth | null {
  current ??= readStoredAuth()
  return current
}

export function getAuthHeader(): string | null {
  return getAuth()?.header ?? null
}

function persist(auth: StoredAuth): StoredAuth {
  current = auth
  try {
    sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth))
  } catch {
    // sessionStorage can be unavailable (private mode); in-memory auth still works.
  }
  return auth
}

/** Stores Basic credentials for the current tab session. */
export function setAuth(
  username: string,
  password: string,
  id?: string,
): StoredAuth {
  const auth: StoredAuth = {
    username,
    header: encodeBasicAuth(username, password),
  }
  if (id) auth.id = id
  return persist(auth)
}

/** Replaces the stored password after a successful password change. */
export function updatePassword(password: string): StoredAuth {
  const auth = getAuth()
  if (!auth) {
    throw new Error('No authenticated session to update')
  }
  return persist({
    ...auth,
    header: encodeBasicAuth(auth.username, password),
  })
}

/** Verifies credentials against the account endpoint, then stores them. */
export async function signIn(
  username: string,
  password: string,
): Promise<StoredAuth> {
  const response = await fetch(`${API_BASE_URL}/api/account`, {
    headers: {
      Accept: 'application/json',
      Authorization: encodeBasicAuth(username, password),
    },
  })

  if (response.status === 401) throw new InvalidCredentialsError()
  if (!response.ok) {
    throw new AuthRequestError(`Sign in failed with status ${response.status}`)
  }

  const body: unknown = await response.json()
  if (!isAccountIdentity(body)) {
    throw new AuthRequestError('Unexpected account response')
  }

  return setAuth(username, password, body.id)
}

export function clearAuth(): void {
  current = null
  try {
    sessionStorage.removeItem(AUTH_STORAGE_KEY)
  } catch {
    // Nothing to clear when storage is unavailable.
  }
}

export function signOut(): void {
  clearAuth()
}
