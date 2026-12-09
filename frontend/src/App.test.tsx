import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { clearAuth, setAuth } from '@/shared/auth/store'
import { jsonResponse } from '@/test/courses'
import { createTestQueryClient } from '@/test/providers'

function renderAt(path: string) {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('App shell', () => {
  beforeEach(() => {
    clearAuth()
    setAuth('admin', 'secret')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse([])))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders the top navigation on the courses route', () => {
    renderAt('/courses')

    expect(screen.getByRole('heading', { name: 'Courses' })).toBeInTheDocument()
    for (const label of ['Courses', 'Compilations', 'Plans']) {
      expect(screen.getByRole('link', { name: label })).toBeInTheDocument()
    }
    expect(screen.queryByRole('link', { name: 'Account' })).toBeNull()
    expect(screen.getByRole('button', { name: 'admin' })).toBeInTheDocument()
  })

  it('redirects the root route to courses', () => {
    renderAt('/')

    expect(screen.getByRole('heading', { name: 'Courses' })).toBeInTheDocument()
  })

  it('renders the settings placeholder', () => {
    renderAt('/settings')

    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument()
  })

  it('renders the account settings placeholder', () => {
    renderAt('/settings/account')

    expect(
      screen.getByRole('heading', { name: 'Account settings' }),
    ).toBeInTheDocument()
  })

  it('renders the not-found page for unknown routes', () => {
    renderAt('/missing')

    expect(
      screen.getByRole('heading', { name: 'Page not found' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Back to courses' }),
    ).toBeInTheDocument()
  })

  it('redirects a signed-out visitor to the login page', () => {
    clearAuth()

    renderAt('/courses')

    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  })
})
