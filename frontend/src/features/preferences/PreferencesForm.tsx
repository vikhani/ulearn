import { Loader2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useUpdatePreferences } from './api'
import type { DefaultCourseVisibility, Preferences, Theme } from './types'

const THEME_OPTIONS: { value: Theme; label: string }[] = [
  { value: 'LIGHT', label: 'Light' },
  { value: 'DARK', label: 'Dark' },
  { value: 'SYSTEM', label: 'System' },
]

const VISIBILITY_OPTIONS: { value: DefaultCourseVisibility; label: string }[] = [
  { value: 'PRIVATE', label: 'Private' },
  { value: 'SHARED', label: 'Shared' },
]

type PreferencesFormProps = {
  preferences: Preferences
}

/** Edits and saves the owner's app preferences, reporting success and failure. */
export function PreferencesForm({ preferences }: PreferencesFormProps) {
  const updatePreferences = useUpdatePreferences()
  const [theme, setTheme] = useState(preferences.theme)
  const [visibility, setVisibility] = useState(
    preferences.defaultCourseVisibility,
  )

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      await updatePreferences.mutateAsync({
        theme,
        defaultCourseVisibility: visibility,
      })
      toast.success('Settings saved')
    } catch {
      toast.error("Couldn't save settings. Try again.")
    }
  }

  return (
    <form className="flex flex-col gap-6" onSubmit={onSubmit}>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2 className="text-lg">Appearance</h2>
          </CardTitle>
          <CardDescription>
            Choose how ulearn looks. System follows your device.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium">Theme</legend>
            <div className="flex flex-wrap gap-4">
              {THEME_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className="flex items-center gap-2 text-sm"
                >
                  <input
                    type="radio"
                    name="theme"
                    value={option.value}
                    checked={theme === option.value}
                    onChange={() => setTheme(option.value)}
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2 className="text-lg">Courses</h2>
          </CardTitle>
          <CardDescription>
            Set the visibility new courses start with. You can still change it
            per course.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium">
              Default course visibility
            </legend>
            <div className="flex flex-wrap gap-4">
              {VISIBILITY_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className="flex items-center gap-2 text-sm"
                >
                  <input
                    type="radio"
                    name="defaultCourseVisibility"
                    value={option.value}
                    checked={visibility === option.value}
                    onChange={() => setVisibility(option.value)}
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>
        </CardContent>
      </Card>

      <div>
        <Button type="submit" disabled={updatePreferences.isPending}>
          {updatePreferences.isPending && (
            <Loader2 className="animate-spin" aria-hidden />
          )}
          {updatePreferences.isPending ? 'Saving…' : 'Save preferences'}
        </Button>
      </div>
    </form>
  )
}
