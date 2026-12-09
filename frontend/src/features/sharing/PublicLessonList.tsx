import { ExternalLink } from 'lucide-react'
import { formatDuration } from '@/features/courses/format'
import type { PublicLesson } from './types'

type PublicLessonListProps = {
  label: string
  lessons: PublicLesson[]
}

/** Renders a shared course's lessons read-only: metadata and links only, never progress. */
export function PublicLessonList({ label, lessons }: PublicLessonListProps) {
  if (lessons.length === 0) {
    return <p className="text-sm text-muted-foreground">No lessons yet.</p>
  }

  return (
    <ol
      aria-label={label}
      className="flex flex-col divide-y divide-border rounded-xl border border-border"
    >
      {[...lessons]
        .sort((a, b) => a.position - b.position)
        .map((lesson) => (
          <li
            key={`${lesson.position}-${lesson.title}`}
            className="flex flex-col gap-2 px-5 py-3"
          >
            <div className="flex items-start gap-3">
              <span className="w-6 text-sm tabular-nums text-muted-foreground">
                {lesson.position + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="break-words font-medium">{lesson.title}</p>
                {!lesson.available && (
                  <p className="text-xs text-muted-foreground">
                    No longer available in the playlist
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-9">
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
        ))}
    </ol>
  )
}
