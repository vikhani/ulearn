import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, problemResponse } from '@/test/courses'
import { renderRoute } from '@/test/providers'
import { SettingsPage } from './SettingsPage'
import type { Preferences } from './types'

const { toastError, toastSuccess } = vi.hoisted(() => ({
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}))

vi.mock('sonner', () => ({
  toast: { error: toastError, success: toastSuccess },
}))

const fetchMock = vi.fn()

const DEFAULTS: Preferences = {
  theme: 'LIGHT',
  defaultCourseVisibility: 'PRIVATE',
}

function renderSettings() {
  return renderRoute(<SettingsPage />, { route: '/settings' })
}

describe('SettingsPage', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    toastError.mockReset()
    toastSuccess.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows the saved preferences', async () => {
    fetchMock.mockResolvedValue(jsonResponse(DEFAULTS))
    renderSettings()

    expect(
      await screen.findByRole('heading', { name: 'Settings' }),
    ).toBeInTheDocument()
    expect(await screen.findByRole('radio', { name: 'Light' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Private' })).toBeChecked()
  })

  it('saves changed preferences and reports success', async () => {
    let current = DEFAULTS
    fetchMock.mockImplementation((_url: string, init: RequestInit = {}) => {
      if (init.method === 'PUT') {
        current = JSON.parse(String(init.body)) as Preferences
        return Promise.resolve(jsonResponse(current))
      }
      return Promise.resolve(jsonResponse(current))
    })
    const user = userEvent.setup()
    renderSettings()

    await user.click(await screen.findByRole('radio', { name: 'Dark' }))
    await user.click(screen.getByRole('radio', { name: 'Shared' }))
    await user.click(screen.getByRole('button', { name: 'Save preferences' }))

    await waitFor(() =>
      expect(toastSuccess).toHaveBeenCalledWith('Settings saved'),
    )
    expect(current).toEqual({
      theme: 'DARK',
      defaultCourseVisibility: 'SHARED',
    })
    expect(toastError).not.toHaveBeenCalled()
  })

  it('reports a failed save and keeps the current selection', async () => {
    fetchMock.mockImplementation((_url: string, init: RequestInit = {}) => {
      if (init.method === 'PUT') {
        return Promise.resolve(problemResponse(500, 'Server error'))
      }
      return Promise.resolve(jsonResponse(DEFAULTS))
    })
    const user = userEvent.setup()
    renderSettings()

    await user.click(await screen.findByRole('radio', { name: 'Dark' }))
    await user.click(screen.getByRole('button', { name: 'Save preferences' }))

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        "Couldn't save settings. Try again.",
      ),
    )
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked()
    expect(toastSuccess).not.toHaveBeenCalled()
  })

  it('shows an error state and retries loading', async () => {
    fetchMock.mockImplementationOnce(() =>
      Promise.resolve(problemResponse(500, 'Server error')),
    )
    const user = userEvent.setup()
    renderSettings()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't load your settings.",
    )

    fetchMock.mockResolvedValue(jsonResponse(DEFAULTS))
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('radio', { name: 'Light' })).toBeChecked()
  })
})
