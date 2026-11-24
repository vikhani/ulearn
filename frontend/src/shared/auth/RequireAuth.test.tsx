import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { RequireAuth } from '@/shared/auth/RequireAuth'
import { clearAuth, setAuth } from '@/shared/auth/store'

function LoginProbe() {
  const location = useLocation()
  const state = location.state as { from?: string } | null
  return <p>Login from {state?.from ?? 'none'}</p>
}

function renderGuard(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<LoginProbe />} />
        <Route element={<RequireAuth />}>
          <Route path="/courses" element={<h1>Courses</h1>} />
          <Route path="/plans" element={<h1>Plans</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('RequireAuth', () => {
  afterEach(() => {
    clearAuth()
  })

  it('redirects signed-out visitors and preserves the intended path', () => {
    clearAuth()

    renderGuard('/plans?tab=week')

    expect(screen.getByText('Login from /plans?tab=week')).toBeInTheDocument()
  })

  it('renders the protected route when signed in', () => {
    setAuth('admin', 'secret')

    renderGuard('/courses')

    expect(screen.getByRole('heading', { name: 'Courses' })).toBeInTheDocument()
  })
})
