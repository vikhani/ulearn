import { Check, RotateCcw, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/shared/api/client'
import { useClearLessonMark, useMarkLesson } from './api'
import type { LessonProgress } from './types'

type LessonActionsProps = {
  courseId: string
  lessonId: string
  lessonTitle: string
  progress: LessonProgress | undefined
}

/** Offers the manual mark actions that match a lesson's current state. */
export function LessonActions({
  courseId,
  lessonId,
  lessonTitle,
  progress,
}: LessonActionsProps) {
  const markLesson = useMarkLesson(courseId)
  const clearMark = useClearLessonMark(courseId)
  const completed = progress?.completed ?? false
  const manual = progress?.manualOverride ?? false
  const pending = markLesson.isPending || clearMark.isPending

  function reportFailure(error: unknown) {
    const message =
      error instanceof ApiError && error.status === 404
        ? 'This lesson is no longer in the course.'
        : "Couldn't update this lesson. Try again."
    toast.error(message, { description: lessonTitle })
  }

  return (
    <div
      role="group"
      aria-label={`Actions for ${lessonTitle}`}
      className="flex items-center gap-1"
    >
      {completed ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Mark not complete: ${lessonTitle}`}
          title="Mark not complete"
          disabled={pending}
          onClick={() =>
            markLesson.mutate(
              { lessonId, completed: false },
              { onError: reportFailure },
            )
          }
        >
          <X aria-hidden />
        </Button>
      ) : (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Mark complete: ${lessonTitle}`}
          title="Mark complete"
          disabled={pending}
          onClick={() =>
            markLesson.mutate(
              { lessonId, completed: true },
              { onError: reportFailure },
            )
          }
        >
          <Check aria-hidden />
        </Button>
      )}
      {manual && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Clear manual mark: ${lessonTitle}`}
          title="Clear manual mark"
          disabled={pending}
          onClick={() => clearMark.mutate(lessonId, { onError: reportFailure })}
        >
          <RotateCcw aria-hidden />
        </Button>
      )}
    </div>
  )
}
