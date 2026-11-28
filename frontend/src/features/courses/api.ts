import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type { Course } from './types'

export const coursesQueryKey = ['courses'] as const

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
    queryKey: [...coursesQueryKey, courseId],
    queryFn: () => api.get<Course>(`/api/courses/${courseId}`),
    enabled: Boolean(courseId),
  })
}

/** Adds a course by playlist URL and keeps the list in sync on success. */
export function useAddCourse() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (url: string) => api.post<Course>('/api/courses', { url }),
    onSuccess: (course) => {
      queryClient.setQueryData<Course[]>(coursesQueryKey, (current) => [
        course,
        ...(current ?? []).filter((item) => item.id !== course.id),
      ])
      void queryClient.invalidateQueries({ queryKey: coursesQueryKey })
    },
  })
}
