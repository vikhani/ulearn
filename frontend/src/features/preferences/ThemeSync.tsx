import { usePreferences } from './api'
import { useThemeApplication } from './theme'

/** Keeps the root theme in sync with the owner's saved preference. */
export function ThemeSync() {
  const preferences = usePreferences()
  useThemeApplication(preferences.data?.theme)
  return null
}
