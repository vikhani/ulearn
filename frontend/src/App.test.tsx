import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import { clearAuth, setAuth } from '@/shared/auth/store'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('App shell', () => {
  beforeEach(() => {
    clearAuth()
    setAuth('admin', 'secret')
  })

  it('renders the top navigation on the courses route', () => {
    renderAt('/courses')

    expect(screen.getByRole('heading', { name: 'Courses' })).toBeInTheDocument()
    for (const label of ['Courses', 'Compilations', 'Plans', 'Account']) {
      expect(screen.getByRole('link', { name: label })).toBeInTheDocument()
    }
  })

  it('redirects the root route to courses', () => {
    renderAt('/')

    expect(screen.getByRole('heading', { name: 'Courses' })).toBeInTheDocument()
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
