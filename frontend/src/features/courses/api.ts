import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type { Course, CourseVisibility } from './types'

export const coursesQueryKey = ['courses'] as const

/** Query key for one owned course, scoped so re-sync can refresh just this course. */
export function courseQueryKey(courseId: string | undefined) {
  return [...coursesQueryKey, courseId] as const
}

/** Loads the signed-in owner's courses, newest first. */
export function useCourses() {
  return useQuery({
    queryKey: coursesQueryKey,
    queryFn: () => api.get<Course[]>('/api/courses'),
  })
}

/** Loads one owned course with its ordered lessons. */
export function useCourse(courseId: string | undefined) {
  return useQuery({
    queryKey: courseQueryKey(courseId),
    queryFn: () => api.get<Course>(`/api/courses/${courseId}`),
    enabled: Boolean(courseId),
  })
}

export type AddCourseInput = {
  url: string
  visibility?: CourseVisibility
}

/** Adds a course by playlist URL and keeps the list in sync on success. */
export function useAddCourse() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ url, visibility }: AddCourseInput) =>
      api.post<Course>(
        '/api/courses',
        visibility ? { url, visibility } : { url },
      ),
    onSuccess: (course) => {
      queryClient.setQueryData<Course[]>(coursesQueryKey, (current) => [
        course,
        ...(current ?? []).filter((item) => item.id !== course.id),
      ])
      void queryClient.invalidateQueries({ queryKey: coursesQueryKey })
    },
  })
}

/**
 * Re-syncs a course against its source playlist. On success the course, its progress, and the
 * course list are invalidated and awaited, so the lesson list and progress reflect the refreshed
 * playlist before the mutation settles.
 */
export function useResyncCourse(courseId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => api.post<Course>(`/api/courses/${courseId}/resync`),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: coursesQueryKey })
    },
  })
}
