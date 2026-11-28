import { bootstrapCredentials } from './credentials'

/** Base URL of the backend API under test, without a trailing slash. */
export function apiBaseUrl(): string {
  return (process.env.VITE_API_BASE_URL ?? 'http://localhost:8080').replace(
    /\/+$/,
    '',
  )
}

/** Basic-auth headers for the bootstrap owner, matching the interim auth scheme. */
export function ownerAuthHeaders(): Record<string, string> {
  const { username, password } = bootstrapCredentials()
  return {
    Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`,
  }
}
