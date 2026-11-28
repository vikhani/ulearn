import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'
import { formatLessons, formatPace, statusLabel } from './format'
import type { PlanStatus, PlanStatusView } from './types'

type StatusPanelProps = {
  status: PlanStatusView
}

/** Shows a study plan's derived schedule status: pace, expected vs actual, and any shortfall. */
export function StatusPanel({ status }: StatusPanelProps) {
  const percent =
    status.totalLessons === 0
      ? 0
      : (status.completedLessons * 100) / status.totalLessons

  return (
    <section
      aria-label="Plan status"
      className="flex flex-col gap-4 rounded-xl border border-border px-5 py-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-medium">Plan status</h3>
        <StatusBadge status={status.status} />
      </div>

      <Progress value={percent} aria-label="Plan progress" />

      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        <StatusRow
          term="Completed"
          value={`${status.completedLessons} of ${status.totalLessons} lessons`}
        />
        <StatusRow
          term="Expected by today"
          value={`${formatLessons(status.expectedLessons)} lessons`}
        />
        <StatusRow
          term="Pace needed"
          value={
            status.status === 'COMPLETED'
              ? '—'
              : `${formatPace(status.requiredPacePerWeek)} lessons/week`
          }
        />
        <StatusRow
          term="Time remaining"
          value={timeRemaining(status.daysRemaining)}
        />
      </dl>

      {status.status === 'BEHIND' && (
        <p role="status" className="text-sm text-destructive">
          {status.shortfallLessons}{' '}
          {status.shortfallLessons === 1 ? 'lesson' : 'lessons'} behind schedule
        </p>
      )}
      {status.status === 'COMPLETED' && (
        <p role="status" className="text-sm text-primary">
          Course complete — this plan is finished.
        </p>
      )}
    </section>
  )
}

function StatusRow({ term, value }: { term: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted-foreground">{term}</dt>
      <dd className="tabular-nums font-medium">{value}</dd>
    </div>
  )
}

function StatusBadge({ status }: { status: PlanStatus }) {
  return (
    <span
      className={cn(
        'rounded-full px-2 py-0.5 text-xs',
        status === 'BEHIND'
          ? 'bg-destructive/10 text-destructive'
          : status === 'COMPLETED'
            ? 'bg-primary/10 text-primary'
            : 'bg-muted text-muted-foreground',
      )}
    >
      {statusLabel(status)}
    </span>
  )
}

function timeRemaining(days: number): string {
  if (days > 0) return `${days} ${days === 1 ? 'day' : 'days'}`
  if (days === 0) return 'Due today'
  return `${-days} ${days === -1 ? 'day' : 'days'} overdue`
}
