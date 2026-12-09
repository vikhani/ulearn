import { ExternalLink, Loader2, RefreshCw } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { CoursePlanTab } from '@/features/plans/CoursePlanTab'
import { CourseProgressPanel } from '@/features/progress/CourseProgressPanel'
import { LessonActions } from '@/features/progress/LessonActions'
import { LessonPlayer } from '@/features/progress/LessonPlayer'
import { useCourseProgress, useHeartbeat } from '@/features/progress/api'
import type { LessonProgress } from '@/features/progress/types'
import { ShareButton } from '@/features/sharing/ShareButton'
import { ApiError } from '@/shared/api/client'
import { cn } from '@/lib/utils'
import { useCourse, useResyncCourse } from './api'
import { resyncCourseFailure } from './errors'
import { formatDate, formatDuration } from './format'
import type { Lesson } from './types'

/** Shows one owned course: its lessons, the embedded player, and progress. */
export function CourseDetailPage() {
  const { id } = useParams<{ id: string }>()
  const course = useCourse(id)
  const progress = useCourseProgress(id)
  const heartbeat = useHeartbeat(id)
  const resync = useResyncCourse(id)
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null)
  const [tab, setTab] = useState<'lessons' | 'plan'>('lessons')

  function handleResync() {
    resync.mutate(undefined, {
      onSuccess: () => toast.success('Course re-synced'),
      onError: (error) => toast.error(resyncCourseFailure(error)),
    })
  }

  if (course.isPending) {
    return (
      <p role="status" className="text-muted-foreground">
        Loading course…
      </p>
    )
  }

  if (course.isError) {
    if (course.error instanceof ApiError && course.error.status === 404) {
      return <CourseNotFound />
    }
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="alert" className="text-destructive">
          Couldn&apos;t load this course.
        </p>
        <Button variant="outline" onClick={() => course.refetch()}>
          Try again
        </Button>
      </div>
    )
  }

  const lessons = [...course.data.lessons].sort(
    (a, b) => a.position - b.position,
  )
  const progressByLesson = new Map(
    (progress.data?.lessons ?? []).map((item) => [item.lessonId, item]),
  )
  const selectedLesson =
    lessons.find((lesson) => lesson.id === selectedLessonId) ?? null

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Link
          to="/courses"
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          Back to courses
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl">{course.data.name}</h1>
            <p className="text-muted-foreground">{course.data.playlistTitle}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={resync.isPending}
              onClick={handleResync}
            >
              {resync.isPending ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : (
                <RefreshCw aria-hidden />
              )}
              {resync.isPending ? 'Re-syncing…' : 'Re-sync'}
            </Button>
            <ShareButton
              resourceType="COURSE"
              resourceId={course.data.id}
              title={course.data.name}
              visibility={course.data.visibility}
            />
          </div>
        </div>
        <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
          <div className="flex gap-1">
            <dt>Lessons</dt>
            <dd>{course.data.lessonCount}</dd>
          </div>
          <div className="flex gap-1">
            <dt>Last synced</dt>
            <dd>{formatDate(course.data.lastSyncedAt)}</dd>
          </div>
        </dl>
      </div>

      <CourseProgressPanel
        progress={progress.data}
        isPending={progress.isPending}
        isError={progress.isError}
        onRetry={() => progress.refetch()}
      />

      <div
        role="tablist"
        aria-label="Course sections"
        className="flex gap-1 border-b border-border"
      >
        <TabButton
          selected={tab === 'lessons'}
          onClick={() => setTab('lessons')}
        >
          Lessons
        </TabButton>
        <TabButton selected={tab === 'plan'} onClick={() => setTab('plan')}>
          Plan
        </TabButton>
      </div>

      {tab === 'lessons' &&
        (lessons.length === 0 ? (
          <p className="text-muted-foreground">
            This course has no lessons yet.
          </p>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            {selectedLesson ? (
              <LessonPlayer
                key={selectedLesson.id}
                lessonId={selectedLesson.id}
                videoId={selectedLesson.videoId}
                title={selectedLesson.title}
                onHeartbeat={(lessonId, watchedSeconds) =>
                  heartbeat.mutate({ lessonId, watchedSeconds })
                }
              />
            ) : (
              <div className="flex aspect-video items-center justify-center rounded-xl border border-dashed border-border px-6 text-center text-sm text-muted-foreground">
                Select an available lesson to start watching.
              </div>
            )}

            <div className="lg:relative lg:min-h-0">
              <ol
                aria-label="Lessons"
                className="flex flex-col divide-y divide-border rounded-xl border border-border lg:absolute lg:inset-0 lg:overflow-y-auto lg:overscroll-contain"
              >
                {lessons.map((lesson) => (
                  <LessonRow
                    key={lesson.id}
                    courseId={course.data.id}
                    lesson={lesson}
                    progress={progressByLesson.get(lesson.id)}
                    selected={lesson.id === selectedLessonId}
                    onSelect={setSelectedLessonId}
                  />
                ))}
              </ol>
            </div>
          </div>
        ))}

      {tab === 'plan' && (
        <div role="tabpanel" aria-label="Plan">
          <CoursePlanTab courseId={course.data.id} />
        </div>
      )}
    </section>
  )
}

function TabButton({
  selected,
  onClick,
  children,
}: {
  selected: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      onClick={onClick}
      className={cn(
        '-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors',
        selected
          ? 'border-primary text-foreground'
          : 'border-transparent text-muted-foreground hover:text-foreground',
      )}
    >
      {children}
    </button>
  )
}

type LessonRowProps = {
  courseId: string
  lesson: Lesson
  progress: LessonProgress | undefined
  selected: boolean
  onSelect: (lessonId: string) => void
}

function LessonRow({
  courseId,
  lesson,
  progress,
  selected,
  onSelect,
}: LessonRowProps) {
  return (
    <li className="flex flex-col gap-2 px-5 py-3">
      <div className="flex items-start gap-3">
        <span className="w-6 text-sm tabular-nums text-muted-foreground">
          {lesson.position + 1}
        </span>
        <div className="min-w-0 flex-1">
          {lesson.available ? (
            <button
              type="button"
              onClick={() => onSelect(lesson.id)}
              aria-current={selected ? 'true' : undefined}
              className={cn(
                'block w-full break-words text-left font-medium underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                selected && 'text-primary',
              )}
            >
              {lesson.title}
            </button>
          ) : (
            <p className="break-words font-medium text-muted-foreground">
              {lesson.title}
            </p>
          )}
          {!lesson.available && (
            <p className="text-xs text-muted-foreground">
              Unavailable — mark complete manually
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-9">
        <LessonStateBadge completed={progress?.completed ?? false} />
        <LessonActions
          courseId={courseId}
          lessonId={lesson.id}
          lessonTitle={lesson.title}
          progress={progress}
        />
        <span className="text-sm tabular-nums text-muted-foreground">
          {formatDuration(lesson.durationSeconds)}
        </span>
        <a
          href={lesson.youtubeUrl}
          target="_blank"
          rel="noreferrer"
          aria-label={`Open ${lesson.title} on YouTube`}
          className="text-muted-foreground underline-offset-4 hover:text-foreground"
        >
          <ExternalLink className="size-4" aria-hidden />
        </a>
      </div>
    </li>
  )
}

function LessonStateBadge({ completed }: { completed: boolean }) {
  return (
    <span
      className={cn(
        'rounded-full px-2 py-0.5 text-xs',
        completed
          ? 'bg-primary/10 text-primary'
          : 'bg-muted text-muted-foreground',
      )}
    >
      {completed ? 'Complete' : 'In progress'}
    </span>
  )
}

function CourseNotFound() {
  return (
    <section className="flex flex-col items-start gap-3">
      <h1 className="text-2xl">Course not found</h1>
      <p className="text-muted-foreground">
        This course does not exist or is not in your library.
      </p>
      <Button asChild variant="outline">
        <Link to="/courses">Back to courses</Link>
      </Button>
    </section>
  )
}
