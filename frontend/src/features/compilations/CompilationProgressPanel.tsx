import { Progress } from '@/components/ui/progress'
import { formatPercent } from './format'
import type { CompilationProgress } from './types'

type CompilationProgressPanelProps = {
  progress: CompilationProgress
}

/** Shows a compilation's weighted progress: completed lessons over all member lessons. */
export function CompilationProgressPanel({
  progress,
}: CompilationProgressPanelProps) {
  const summary =
    progress.totalLessons === 0
      ? 'No lessons in these courses yet.'
      : `${progress.completedLessons} of ${progress.totalLessons} lessons complete across members.`

  return (
    <section
      aria-label="Weighted progress"
      className="flex flex-col gap-3 rounded-xl border border-border px-5 py-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-heading text-lg">Weighted progress</h2>
        <span className="text-sm font-medium tabular-nums">
          {formatPercent(progress.progressPercent)}
        </span>
      </div>
      <Progress
        value={progress.progressPercent ?? 0}
        aria-label="Weighted progress"
      />
      <p className="text-sm text-muted-foreground">{summary}</p>
    </section>
  )
}
