import { QueryClientProvider } from '@tanstack/react-query'
import { act, render, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse } from '@/test/courses'
import { createTestQueryClient } from '@/test/providers'
import { ThemeSync } from './ThemeSync'
import { applyTheme, resolveTheme, useThemeApplication } from './theme'

const fetchMock = vi.fn()

function installMatchMedia(matches: boolean) {
  let listener: ((event: MediaQueryListEvent) => void) | null = null
  const media = {
    matches,
    media: '(prefers-color-scheme: dark)',
    onchange: null,
    addEventListener: vi.fn(
      (_type: string, callback: (event: MediaQueryListEvent) => void) => {
        listener = callback
      },
    ),
    removeEventListener: vi.fn(
      (_type: string, callback: (event: MediaQueryListEvent) => void) => {
        if (listener === callback) listener = null
      },
    ),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }

  vi.stubGlobal('matchMedia', vi.fn(() => media as unknown as MediaQueryList))

  return {
    media,
    change(next: boolean) {
      media.matches = next
      listener?.({ matches: next } as MediaQueryListEvent)
    },
  }
}

describe('theme application', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    delete document.documentElement.dataset.theme
  })

  it('resolves explicit and system themes', () => {
    expect(resolveTheme('LIGHT', true)).toBe('light')
    expect(resolveTheme('DARK', false)).toBe('dark')
    expect(resolveTheme('SYSTEM', true)).toBe('dark')
    expect(resolveTheme('SYSTEM', false)).toBe('light')
  })

  it('writes the resolved theme to the root data attribute', () => {
    installMatchMedia(false)

    applyTheme('DARK')
    expect(document.documentElement.dataset.theme).toBe('dark')

    applyTheme('LIGHT')
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('re-resolves SYSTEM when the operating system preference changes', () => {
    const media = installMatchMedia(false)

    const { unmount } = renderHook(() => useThemeApplication('SYSTEM'))
    expect(document.documentElement.dataset.theme).toBe('light')

    act(() => media.change(true))
    expect(document.documentElement.dataset.theme).toBe('dark')

    unmount()
    expect(media.media.removeEventListener).toHaveBeenCalled()
  })

  it('applies the saved theme from the preferences query', async () => {
    installMatchMedia(false)
    fetchMock.mockResolvedValue(
      jsonResponse({ theme: 'DARK', defaultCourseVisibility: 'PRIVATE' }),
    )

    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <ThemeSync />
      </QueryClientProvider>,
    )

    await waitFor(() =>
      expect(document.documentElement.dataset.theme).toBe('dark'),
    )
  })
})
