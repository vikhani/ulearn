import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import type { CourseProgress } from './types'

type CourseProgressPanelProps = {
  progress: CourseProgress | undefined
  isPending: boolean
  isError: boolean
  onRetry: () => void
}

/** Shows the course progress bar, its completed/total summary, and the in-app tracking note. */
export function CourseProgressPanel({
  progress,
  isPending,
  isError,
  onRetry,
}: CourseProgressPanelProps) {
  return (
    <section className="flex flex-col gap-2 rounded-xl border border-border px-5 py-4">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-medium">Course progress</span>
        <span className="tabular-nums text-muted-foreground">
          {summaryLabel(progress, isPending, isError)}
        </span>
      </div>
      <Progress
        value={progress?.progressPercent ?? 0}
        aria-label="Course progress"
      />
      <p className="text-xs text-muted-foreground">
        Progress is tracked only when you watch inside ulearn.
      </p>
      {isError && (
        <div className="flex items-center gap-3">
          <p role="alert" className="text-sm text-destructive">
            Couldn&apos;t load your progress.
          </p>
          <Button variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </section>
  )
}

function summaryLabel(
  progress: CourseProgress | undefined,
  isPending: boolean,
  isError: boolean,
): string {
  if (isPending) return 'Loading…'
  if (isError || !progress) return '—'
  if (progress.progressPercent === null) return 'No lessons'
  return `${progress.completedLessons}/${progress.totalLessons} complete · ${Math.round(
    progress.progressPercent,
  )}%`
}
