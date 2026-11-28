import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { clearAuth, getAuth, setAuth } from '@/shared/auth/store'
import { AccountMenu } from './AccountMenu'

function renderMenu() {
  return render(
    <MemoryRouter initialEntries={['/courses']}>
      <Routes>
        <Route path="/courses" element={<AccountMenu />} />
        <Route path="/login" element={<h1>Sign in</h1>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('AccountMenu', () => {
  afterEach(() => {
    clearAuth()
  })

  it('shows nothing while signed out', () => {
    clearAuth()

    renderMenu()

    expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull()
  })

  it('signs out and returns to the login page', async () => {
    setAuth('admin', 'secret')
    renderMenu()

    expect(screen.getByText('admin')).toBeInTheDocument()
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Sign out' }))

    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(getAuth()).toBeNull()
  })
})
