import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useUpdatePreferences } from './api'
import type { Preferences } from './types'

const preferencesSchema = z.object({
  theme: z.enum(['LIGHT', 'DARK', 'SYSTEM']),
  defaultCourseVisibility: z.enum(['PRIVATE', 'SHARED']),
})

type PreferencesValues = z.infer<typeof preferencesSchema>

const THEME_OPTIONS = [
  { value: 'LIGHT', label: 'Light' },
  { value: 'DARK', label: 'Dark' },
  { value: 'SYSTEM', label: 'System' },
] as const

const VISIBILITY_OPTIONS = [
  { value: 'PRIVATE', label: 'Private' },
  { value: 'SHARED', label: 'Shared' },
] as const

type PreferencesFormProps = {
  preferences: Preferences
}

/** Edits and saves the owner's app preferences, reporting success and failure. */
export function PreferencesForm({ preferences }: PreferencesFormProps) {
  const updatePreferences = useUpdatePreferences()
  const { register, handleSubmit, reset, formState } =
    useForm<PreferencesValues>({
      resolver: zodResolver(preferencesSchema),
      defaultValues: preferences,
    })

  useEffect(() => {
    reset(preferences)
  }, [preferences, reset])

  async function onSubmit(values: PreferencesValues) {
    try {
      await updatePreferences.mutateAsync(values)
      toast.success('Settings saved')
    } catch {
      toast.error("Couldn't save settings. Try again.")
    }
  }

  return (
    <form className="flex flex-col gap-6" onSubmit={handleSubmit(onSubmit)}>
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
                    value={option.value}
                    {...register('theme')}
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
                    value={option.value}
                    {...register('defaultCourseVisibility')}
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>
        </CardContent>
      </Card>

      <div>
        <Button type="submit" disabled={formState.isSubmitting}>
          {formState.isSubmitting && (
            <Loader2 className="animate-spin" aria-hidden />
          )}
          {formState.isSubmitting ? 'Saving…' : 'Save preferences'}
        </Button>
      </div>
    </form>
  )
}
