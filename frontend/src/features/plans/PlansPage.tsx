import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { useCourses } from '@/features/courses/api'
import { formatDate } from '@/features/courses/format'
import { usePlans } from './api'
import { formatPace, statusLabel } from './format'
import type { StudyPlan } from './types'

/** Lists every study plan the owner has, with its course and derived status. */
export function PlansPage() {
  const plans = usePlans()
  const courses = useCourses()

  const courseNames = new Map(
    (courses.data ?? []).map((course) => [course.id, course.name]),
  )

  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-2xl">Plans</h1>

      {plans.isPending && (
        <p role="status" className="text-muted-foreground">
          Loading plans…
        </p>
      )}

      {plans.isError && (
        <div className="flex flex-col items-start gap-3">
          <p role="alert" className="text-destructive">
            Couldn&apos;t load your plans.
          </p>
          <Button variant="outline" onClick={() => plans.refetch()}>
            Try again
          </Button>
        </div>
      )}

      {plans.isSuccess && plans.data.length === 0 && (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-border px-6 py-10">
          <h2 className="text-xl">No study plans yet</h2>
          <p className="text-muted-foreground">
            Open a course and add a goal and a study plan to start tracking your
            pace.
          </p>
          <Button asChild>
            <Link to="/courses">Browse your courses</Link>
          </Button>
        </div>
      )}

      {plans.isSuccess && plans.data.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2">
          {plans.data.map((plan) => (
            <li key={plan.id}>
              <PlanCard
                plan={plan}
                courseName={courseNames.get(plan.courseId)}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function PlanCard({
  plan,
  courseName,
}: {
  plan: StudyPlan
  courseName: string | undefined
}) {
  const { status } = plan
  const percent =
    status.totalLessons === 0
      ? 0
      : (status.completedLessons * 100) / status.totalLessons
  const paceLabel =
    status.status === 'COMPLETED'
      ? 'Complete'
      : `${formatPace(status.requiredPacePerWeek)} lessons/week needed`

  return (
    <Card className="h-full py-0">
      <Link
        to={`/courses/${plan.courseId}`}
        className="flex h-full flex-col gap-4 rounded-xl p-5 transition-colors hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <CardHeader className="px-0">
          <CardTitle>
            <h2 className="text-lg">{courseName ?? 'Course'}</h2>
          </CardTitle>
          <CardDescription>
            Target {formatDate(plan.targetDate)} · {statusLabel(status.status)}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 px-0 text-sm text-muted-foreground">
          <Progress value={percent} aria-label="Plan progress" />
          <div className="flex items-center justify-between gap-3">
            <span>
              {status.completedLessons}/{status.totalLessons} lessons
            </span>
            <span>{paceLabel}</span>
          </div>
        </CardContent>
      </Link>
    </Card>
  )
}
