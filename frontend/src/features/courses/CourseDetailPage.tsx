import { Link, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/shared/api/client'
import { useCourse } from './api'
import { formatDate, formatDuration } from './format'
import type { Lesson } from './types'

/** Shows one owned course and its ordered lessons. */
export function CourseDetailPage() {
  const { id } = useParams<{ id: string }>()
  const course = useCourse(id)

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

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Link
          to="/courses"
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          Back to courses
        </Link>
        <h1 className="text-2xl">{course.data.name}</h1>
        <p className="text-muted-foreground">{course.data.playlistTitle}</p>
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

      {lessons.length === 0 ? (
        <p className="text-muted-foreground">This course has no lessons yet.</p>
      ) : (
        <ol
          aria-label="Lessons"
          className="flex flex-col divide-y divide-border rounded-xl border border-border"
        >
          {lessons.map((lesson) => (
            <LessonRow key={lesson.id} lesson={lesson} />
          ))}
        </ol>
      )}
    </section>
  )
}

function LessonRow({ lesson }: { lesson: Lesson }) {
  return (
    <li className="flex flex-wrap items-center gap-3 px-5 py-3">
      <span className="w-6 text-sm tabular-nums text-muted-foreground">
        {lesson.position + 1}
      </span>
      <a
        href={lesson.youtubeUrl}
        target="_blank"
        rel="noreferrer"
        className="min-w-0 flex-1 truncate font-medium underline-offset-4 hover:underline"
      >
        {lesson.title}
      </a>
      <span className="text-sm tabular-nums text-muted-foreground">
        {formatDuration(lesson.durationSeconds)}
      </span>
      <span
        className={
          lesson.available
            ? 'rounded-full bg-accent px-2 py-0.5 text-xs text-accent-foreground'
            : 'rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground'
        }
      >
        {lesson.available ? 'Available' : 'Unavailable'}
      </span>
    </li>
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
