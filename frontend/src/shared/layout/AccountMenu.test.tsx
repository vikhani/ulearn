import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { clearAuth, getAuth, setAuth } from '@/shared/auth/store'
import { createTestQueryClient } from '@/test/providers'
import { AccountMenu } from './AccountMenu'

function renderMenu() {
  const queryClient = createTestQueryClient()
  const result = render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/courses']}>
        <Routes>
          <Route path="/courses" element={<AccountMenu />} />
          <Route path="/settings" element={<h1>Settings</h1>} />
          <Route path="/settings/account" element={<h1>Account settings</h1>} />
          <Route path="/login" element={<h1>Sign in</h1>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return { queryClient, ...result }
}

async function openMenu() {
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'admin' }))
  return user
}

describe('AccountMenu', () => {
  afterEach(() => {
    clearAuth()
    delete document.documentElement.dataset.theme
  })

  it('shows nothing while signed out', () => {
    clearAuth()

    renderMenu()

    expect(screen.queryByRole('button', { name: 'admin' })).toBeNull()
  })

  it('opens the account menu from the username', async () => {
    setAuth('admin', 'secret')
    renderMenu()

    await openMenu()

    expect(screen.getByRole('menu')).toHaveClass('glass')
    expect(
      screen.getByRole('menuitem', { name: 'Settings' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('menuitem', { name: 'Account settings' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Log out' })).toBeInTheDocument()
  })

  it('navigates to settings', async () => {
    setAuth('admin', 'secret')
    renderMenu()

    const user = await openMenu()
    await user.click(screen.getByRole('menuitem', { name: 'Settings' }))

    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument()
  })

  it('navigates to account settings', async () => {
    setAuth('admin', 'secret')
    renderMenu()

    const user = await openMenu()
    await user.click(screen.getByRole('menuitem', { name: 'Account settings' }))

    expect(
      screen.getByRole('heading', { name: 'Account settings' }),
    ).toBeInTheDocument()
  })

  it('signs out and returns to the login page', async () => {
    setAuth('admin', 'secret')
    renderMenu()

    const user = await openMenu()
    await user.click(screen.getByRole('menuitem', { name: 'Log out' }))

    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(getAuth()).toBeNull()
  })

  it('clears the applied theme on sign out', async () => {
    setAuth('admin', 'secret')
    document.documentElement.dataset.theme = 'dark'
    renderMenu()

    const user = await openMenu()
    await user.click(screen.getByRole('menuitem', { name: 'Log out' }))

    expect(document.documentElement.dataset.theme).toBeUndefined()
  })

  it('discards cached preferences on sign out', async () => {
    setAuth('admin', 'secret')
    const { queryClient } = renderMenu()
    queryClient.setQueryData(['preferences'], {
      theme: 'DARK',
      defaultCourseVisibility: 'SHARED',
    })

    const user = await openMenu()
    await user.click(screen.getByRole('menuitem', { name: 'Log out' }))

    expect(queryClient.getQueryData(['preferences'])).toBeUndefined()
  })
})
