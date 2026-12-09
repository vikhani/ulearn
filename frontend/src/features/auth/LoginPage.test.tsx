import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LoginPage } from '@/features/auth/LoginPage'
import { AUTH_STORAGE_KEY, clearAuth, setAuth } from '@/shared/auth/store'

const { toastError } = vi.hoisted(() => ({ toastError: vi.fn() }))

vi.mock('sonner', () => ({ toast: { error: toastError } }))

const fetchMock = vi.fn()

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

type RenderOptions = {
  from?: string
}

function renderLogin({ from }: RenderOptions = {}) {
  return render(
    <MemoryRouter
      initialEntries={[
        from ? { pathname: '/login', state: { from } } : '/login',
      ]}
    >
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/courses" element={<h1>Courses</h1>} />
        <Route path="/plans" element={<h1>Plans</h1>} />
      </Routes>
    </MemoryRouter>,
  )
}

async function submitCredentials(username = 'admin', password = 'secret') {
  const user = userEvent.setup()
  if (username) await user.type(screen.getByLabelText('Username'), username)
  if (password) await user.type(screen.getByLabelText('Password'), password)
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
  return user
}

describe('LoginPage', () => {
  beforeEach(() => {
    clearAuth()
    sessionStorage.clear()
    fetchMock.mockReset()
    toastError.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    clearAuth()
    vi.unstubAllGlobals()
  })

  it('validates that both fields are required', async () => {
    renderLogin()

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Username is required')).toBeInTheDocument()
    expect(screen.getByText('Password is required')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('signs in, stores the session, and navigates to courses', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ id: 'user-1', username: 'admin', displayName: null }),
    )
    renderLogin()

    await submitCredentials()

    expect(
      await screen.findByRole('heading', { name: 'Courses' }),
    ).toBeInTheDocument()
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/account')
    expect(new Headers(init.headers).get('Authorization')).toBe(
      `Basic ${btoa('admin:secret')}`,
    )
    const stored = JSON.parse(sessionStorage.getItem(AUTH_STORAGE_KEY)!)
    expect(stored).toMatchObject({ id: 'user-1', username: 'admin' })
  })

  it('returns to the intended route after signing in', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ id: 'user-1', username: 'admin', displayName: null }),
    )
    renderLogin({ from: '/plans' })

    await submitCredentials()

    expect(
      await screen.findByRole('heading', { name: 'Plans' }),
    ).toBeInTheDocument()
  })

  it('shows an inline error and makes no repeat request on 401', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }))
    renderLogin()

    await submitCredentials('admin', 'wrong')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid username or password',
    )
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(sessionStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()
  })

  it('shows a toast when the request fails without a response', async () => {
    fetchMock.mockRejectedValue(new TypeError('offline'))
    renderLogin()

    await submitCredentials()

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("Couldn't sign in. Try again."),
    )
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('disables the submit button and shows a spinner while pending', async () => {
    let resolveRequest: (response: Response) => void = () => {}
    fetchMock.mockReturnValue(
      new Promise<Response>((resolve) => {
        resolveRequest = resolve
      }),
    )
    renderLogin()

    await submitCredentials()

    const pendingButton = screen.getByRole('button', { name: 'Signing in…' })
    expect(pendingButton).toBeDisabled()

    resolveRequest(jsonResponse({ id: 'user-1', username: 'admin', displayName: null }))
    expect(
      await screen.findByRole('heading', { name: 'Courses' }),
    ).toBeInTheDocument()
  })

  it('redirects an already signed-in visitor to courses', () => {
    setAuth('admin', 'secret', 'user-1')
    renderLogin()

    expect(screen.getByRole('heading', { name: 'Courses' })).toBeInTheDocument()
  })
})
