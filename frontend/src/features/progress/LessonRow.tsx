import { ExternalLink } from 'lucide-react'
import { Progress } from '@/components/ui/progress'
import { formatDuration } from '@/features/courses/format'
import type { Lesson } from '@/features/courses/types'
import { cn } from '@/lib/utils'
import { LessonActions } from './LessonActions'
import { lessonWatchedPercent } from './format'
import type { LessonProgress } from './types'

type LessonRowProps = {
  courseId: string
  lesson: Lesson
  progress: LessonProgress | undefined
  selected: boolean
  onSelect: (lessonId: string) => void
}

/** One Lesson in a Course's list: its position, title, status, watched progress, and actions. */
export function LessonRow({
  courseId,
  lesson,
  progress,
  selected,
  onSelect,
}: LessonRowProps) {
  const watchedPercent = lessonWatchedPercent(
    progress?.maxWatchedSeconds ?? 0,
    lesson.durationSeconds,
  )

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
          <div className="mt-2 flex items-center gap-2">
            <Progress
              value={watchedPercent}
              aria-label={`Watched progress: ${lesson.title}`}
              className="h-1.5 max-w-40"
            />
            <span className="text-xs tabular-nums text-muted-foreground">
              {watchedPercent}%
            </span>
          </div>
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

/** The completion state pill shown next to a Lesson's controls. */
export function LessonStateBadge({ completed }: { completed: boolean }) {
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
