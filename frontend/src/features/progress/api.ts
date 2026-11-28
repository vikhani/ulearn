import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type { CourseProgress, LessonProgress } from './types'

/** Query key for one course's progress, scoped so heartbeats can invalidate just this course. */
export function progressQueryKey(courseId: string | undefined) {
  return ['courses', courseId, 'progress'] as const
}

/** Loads the owner's progress through a course's lessons. */
export function useCourseProgress(courseId: string | undefined) {
  return useQuery({
    queryKey: progressQueryKey(courseId),
    queryFn: () => api.get<CourseProgress>(`/api/courses/${courseId}/progress`),
    enabled: Boolean(courseId),
  })
}

export type HeartbeatInput = {
  lessonId: string
  watchedSeconds: number
}

/** Posts playback heartbeats and refreshes the course progress on each success. */
export function useHeartbeat(courseId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ lessonId, watchedSeconds }: HeartbeatInput) =>
      api.post<LessonProgress>(
        `/api/courses/${courseId}/lessons/${lessonId}/heartbeat`,
        { watchedSeconds },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: progressQueryKey(courseId),
      })
    },
  })
}

export type MarkLessonInput = {
  lessonId: string
  completed: boolean
}

/** Sets a manual completion mark that takes precedence over automatic tracking. */
export function useMarkLesson(courseId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ lessonId, completed }: MarkLessonInput) =>
      api.put<LessonProgress>(
        `/api/courses/${courseId}/lessons/${lessonId}/progress`,
        { completed },
      ),
    onSuccess: (lesson) => {
      applyLessonProgress(queryClient, courseId, lesson)
    },
  })
}

/** Clears a manual mark, returning the lesson to automatic tracking. */
export function useClearLessonMark(courseId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (lessonId: string) =>
      api.delete<LessonProgress>(
        `/api/courses/${courseId}/lessons/${lessonId}/progress`,
      ),
    onSuccess: (lesson) => {
      applyLessonProgress(queryClient, courseId, lesson)
    },
  })
}

/**
 * Writes the server's lesson state into the cached course progress, recomputing the summary, then
 * refetches so lessons the server changed but did not return stay authoritative.
 */
function applyLessonProgress(
  queryClient: QueryClient,
  courseId: string | undefined,
  lesson: LessonProgress,
) {
  queryClient.setQueryData<CourseProgress>(
    progressQueryKey(courseId),
    (current) => (current ? withLesson(current, lesson) : current),
  )
  void queryClient.invalidateQueries({ queryKey: progressQueryKey(courseId) })
}

function withLesson(
  progress: CourseProgress,
  lesson: LessonProgress,
): CourseProgress {
  const lessons = progress.lessons.map((item) =>
    item.lessonId === lesson.lessonId ? lesson : item,
  )
  const completedLessons = lessons.filter((item) => item.completed).length
  return {
    ...progress,
    lessons,
    completedLessons,
    progressPercent:
      progress.totalLessons === 0
        ? null
        : (completedLessons * 100) / progress.totalLessons,
    complete:
      progress.totalLessons > 0 && completedLessons === progress.totalLessons,
  }
}
