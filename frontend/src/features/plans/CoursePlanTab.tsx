import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { useGoal, usePlan } from './api'
import { GoalForm } from './GoalForm'
import { PlanForm } from './PlanForm'
import { StatusPanel } from './StatusPanel'

type CoursePlanTabProps = {
  courseId: string
}

/** The Plan tab for one course: its goal, its study plan, and the plan's derived status. */
export function CoursePlanTab({ courseId }: CoursePlanTabProps) {
  const goal = useGoal(courseId)
  const plan = usePlan(courseId)

  return (
    <div className="flex flex-col gap-6">
      <section
        aria-label="Goal"
        className="flex flex-col gap-3 rounded-xl border border-border px-5 py-4"
      >
        <h2 className="font-heading text-lg">Goal</h2>
        <Loadable
          isPending={goal.isPending}
          isError={goal.isError}
          onRetry={() => goal.refetch()}
          label="goal"
        >
          <GoalForm courseId={courseId} goal={goal.data ?? null} />
        </Loadable>
      </section>

      <section
        aria-label="Study plan"
        className="flex flex-col gap-3 rounded-xl border border-border px-5 py-4"
      >
        <h2 className="font-heading text-lg">Study plan</h2>
        <Loadable
          isPending={plan.isPending}
          isError={plan.isError}
          onRetry={() => plan.refetch()}
          label="plan"
        >
          <div className="flex flex-col gap-5">
            <PlanForm courseId={courseId} plan={plan.data ?? null} />
            {plan.data && <StatusPanel status={plan.data.status} />}
          </div>
        </Loadable>
      </section>
    </div>
  )
}

type LoadableProps = {
  isPending: boolean
  isError: boolean
  onRetry: () => void
  label: string
  children: ReactNode
}

/** Renders a section's loading and error states around its content. */
function Loadable({
  isPending,
  isError,
  onRetry,
  label,
  children,
}: LoadableProps) {
  if (isPending) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Loading {label}…
      </p>
    )
  }
  if (isError) {
    return (
      <div className="flex items-center gap-3">
        <p role="alert" className="text-sm text-destructive">
          Couldn&apos;t load the {label}.
        </p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      </div>
    )
  }
  return <>{children}</>
}
