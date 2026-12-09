import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AUTH_STORAGE_KEY, clearAuth, setAuth } from '@/shared/auth/store'
import { createTestQueryClient } from '@/test/providers'
import { AccountSettingsPage } from './AccountSettingsPage'

const { toastSuccess, toastError } = vi.hoisted(() => ({
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}))

vi.mock('sonner', () => ({ toast: { success: toastSuccess, error: toastError } }))

const fetchMock = vi.fn()

function jsonResponse(body: unknown, status = 200) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function problemResponse(status: number, title: string, detail?: string) {
  return new Response(JSON.stringify({ status, title, detail }), {
    status,
    headers: { 'Content-Type': 'application/problem+json' },
  })
}

function renderPage() {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <MemoryRouter initialEntries={['/settings/account']}>
        <Routes>
          <Route path="/settings/account" element={<AccountSettingsPage />} />
          <Route path="/login" element={<h1>Login</h1>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('AccountSettingsPage', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    toastSuccess.mockReset()
    toastError.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    clearAuth()
    sessionStorage.clear()
    setAuth('admin', 'secret', 'user-1')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    clearAuth()
  })

  it('loads and shows the profile', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ id: 'user-1', username: 'admin', displayName: 'Admin' }),
    )
    renderPage()

    expect(await screen.findByLabelText('Username')).toHaveValue('admin')
    expect(screen.getByLabelText('Display name')).toHaveValue('Admin')
  })

  it('saves a trimmed display name', async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({ id: 'user-1', username: 'admin', displayName: 'Admin' }),
      )
      .mockResolvedValueOnce(
        jsonResponse({ id: 'user-1', username: 'admin', displayName: 'Alice' }),
      )
    const user = userEvent.setup()
    renderPage()
    const input = await screen.findByLabelText('Display name')
    await user.clear(input)
    await user.type(input, '  Alice  ')
    await user.click(screen.getByRole('button', { name: 'Save profile' }))

    await waitFor(() => expect(toastSuccess).toHaveBeenCalledWith('Profile saved'))
    const patchCall = fetchMock.mock.calls[1]
    expect(patchCall[0]).toBe('/api/account')
    expect(patchCall[1]).toMatchObject({ method: 'PATCH' })
    expect(patchCall[1].body).toBe(JSON.stringify({ displayName: 'Alice' }))
  })

  it('clears the display name when saved empty', async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({ id: 'user-1', username: 'admin', displayName: 'Admin' }),
      )
      .mockResolvedValueOnce(
        jsonResponse({ id: 'user-1', username: 'admin', displayName: null }),
      )
    const user = userEvent.setup()
    renderPage()
    const input = await screen.findByLabelText('Display name')
    await user.clear(input)
    await user.click(screen.getByRole('button', { name: 'Save profile' }))

    await waitFor(() => expect(toastSuccess).toHaveBeenCalledWith('Profile saved'))
    expect(fetchMock.mock.calls[1][1].body).toBe(
      JSON.stringify({ displayName: null }),
    )
  })

  it('changes the password and refreshes stored credentials', async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({ id: 'user-1', username: 'admin', displayName: null }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
    const user = userEvent.setup()
    renderPage()
    await screen.findByLabelText('Username')

    await user.type(screen.getByLabelText('Current password'), 'secret')
    await user.type(screen.getByLabelText('New password'), 'new-secret-1')
    await user.type(screen.getByLabelText('Confirm new password'), 'new-secret-1')
    await user.click(screen.getByRole('button', { name: 'Change password' }))

    await waitFor(() =>
      expect(toastSuccess).toHaveBeenCalledWith('Password changed'),
    )
    const stored = JSON.parse(sessionStorage.getItem(AUTH_STORAGE_KEY)!)
    expect(stored.header).toBe(`Basic ${btoa('admin:new-secret-1')}`)
    expect(screen.getByLabelText('Current password')).toHaveValue('')
  })

  it('reports a failed password change without clearing the session', async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({ id: 'user-1', username: 'admin', displayName: null }),
      )
      .mockResolvedValueOnce(
        problemResponse(400, 'Validation failed', 'Password change request is invalid'),
      )
    const user = userEvent.setup()
    renderPage()
    await screen.findByLabelText('Username')

    await user.type(screen.getByLabelText('Current password'), 'wrong')
    await user.type(screen.getByLabelText('New password'), 'new-secret-1')
    await user.type(screen.getByLabelText('Confirm new password'), 'new-secret-1')
    await user.click(screen.getByRole('button', { name: 'Change password' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Password change request is invalid',
    )
    const stored = JSON.parse(sessionStorage.getItem(AUTH_STORAGE_KEY)!)
    expect(stored.header).toBe(`Basic ${btoa('admin:secret')}`)
  })

  it('logs out from the page', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ id: 'user-1', username: 'admin', displayName: null }),
    )
    const user = userEvent.setup()
    renderPage()
    await screen.findByLabelText('Username')

    await user.click(screen.getByRole('button', { name: 'Log out' }))

    expect(await screen.findByRole('heading', { name: 'Login' })).toBeInTheDocument()
    expect(sessionStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()
  })
})
