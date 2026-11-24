import { getAuthHeader } from '@/shared/auth/store'

export type ProblemDetails = {
  status?: number
  title?: string
  detail?: string
}

/** An HTTP failure mapped from a problem+json (or plain) response body. */
export class ApiError extends Error {
  readonly status: number
  readonly title: string
  readonly detail?: string

  constructor(status: number, title: string, detail?: string) {
    super(detail ?? title)
    this.name = 'ApiError'
    this.status = status
    this.title = title
    this.detail = detail
  }

  static async fromResponse(response: Response): Promise<ApiError> {
    const fallbackTitle =
      response.statusText || `Request failed with status ${response.status}`
    let body: ProblemDetails | null = null

    try {
      const text = await response.text()
      if (text) body = JSON.parse(text) as ProblemDetails
    } catch {
      body = null
    }

    const title =
      typeof body?.title === 'string' && body.title ? body.title : fallbackTitle
    const detail = typeof body?.detail === 'string' ? body.detail : undefined
    return new ApiError(response.status, title, detail)
  }
}

export type RequestOptions = {
  headers?: HeadersInit
  body?: unknown
  signal?: AbortSignal
}

const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')

async function request<T>(
  path: string,
  method: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers = new Headers(options.headers)
  const authHeader = getAuthHeader()
  if (authHeader) headers.set('Authorization', authHeader)

  let body: string | undefined
  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
    body = JSON.stringify(options.body)
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body,
    signal: options.signal,
  })

  if (!response.ok) throw await ApiError.fromResponse(response)
  if (response.status === 204) return undefined as T

  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, 'GET', options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, 'POST', { ...options, body }),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, 'PUT', { ...options, body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, 'PATCH', { ...options, body }),
  delete: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, 'DELETE', options),
}
