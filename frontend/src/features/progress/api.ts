import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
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
