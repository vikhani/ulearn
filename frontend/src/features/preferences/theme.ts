import { useEffect } from 'react'
import type { Theme } from './types'

export type ResolvedTheme = 'light' | 'dark'

const DARK_QUERY = '(prefers-color-scheme: dark)'

/** Resolves a stored theme to the concrete theme the app renders. */
export function resolveTheme(theme: Theme, prefersDark: boolean): ResolvedTheme {
  if (theme === 'SYSTEM') return prefersDark ? 'dark' : 'light'
  return theme === 'DARK' ? 'dark' : 'light'
}

/** Applies a theme to the root element and returns the resolved value. */
export function applyTheme(
  theme: Theme,
  root: HTMLElement = document.documentElement,
): ResolvedTheme {
  const prefersDark = window.matchMedia(DARK_QUERY).matches
  const resolved = resolveTheme(theme, prefersDark)
  root.dataset.theme = resolved
  return resolved
}

/** Applies the saved theme, re-resolving SYSTEM whenever the OS preference changes. */
export function useThemeApplication(theme: Theme | undefined) {
  useEffect(() => {
    if (!theme) return

    const media = window.matchMedia(DARK_QUERY)
    const update = () => applyTheme(theme)
    update()

    if (theme !== 'SYSTEM') return
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [theme])
}
