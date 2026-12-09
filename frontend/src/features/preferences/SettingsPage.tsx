import { Button } from '@/components/ui/button'
import { usePreferences } from './api'
import { PreferencesForm } from './PreferencesForm'

/** The Settings hub: loads the owner's preferences and edits them in one page. */
export function SettingsPage() {
  const preferences = usePreferences()

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl">Settings</h1>
        <p className="text-muted-foreground">
          Manage how ulearn behaves for your account.
        </p>
      </header>

      {preferences.isPending && (
        <p role="status" className="text-muted-foreground">
          Loading settings…
        </p>
      )}

      {preferences.isError && (
        <div className="flex flex-col items-start gap-3">
          <p role="alert" className="text-destructive">
            Couldn&apos;t load your settings.
          </p>
          <Button variant="outline" onClick={() => preferences.refetch()}>
            Try again
          </Button>
        </div>
      )}

      {preferences.isSuccess && (
        <PreferencesForm
          key={`${preferences.data.theme}-${preferences.data.defaultCourseVisibility}`}
          preferences={preferences.data}
        />
      )}
    </section>
  )
}
