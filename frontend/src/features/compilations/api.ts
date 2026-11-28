import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type { Compilation, CompilationVisibility } from './types'

export const compilationsQueryKey = ['compilations'] as const

/** Query key for one compilation, scoped so member writes refresh just that compilation. */
export function compilationQueryKey(id: string | undefined) {
  return ['compilations', id] as const
}

/** Loads the owner's compilations, newest first. */
export function useCompilations() {
  return useQuery({
    queryKey: compilationsQueryKey,
    queryFn: () => api.get<Compilation[]>('/api/compilations'),
  })
}

/** Loads one owned compilation with its ordered members and weighted progress. */
export function useCompilation(id: string | undefined) {
  return useQuery({
    queryKey: compilationQueryKey(id),
    queryFn: () => api.get<Compilation>(`/api/compilations/${id}`),
    enabled: Boolean(id),
  })
}

/** Creates a compilation and refreshes the owner's list. */
export function useCreateCompilation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (title: string) =>
      api.post<Compilation>('/api/compilations', { title }),
    onSuccess: (compilation) => {
      queryClient.setQueryData(compilationQueryKey(compilation.id), compilation)
      void queryClient.invalidateQueries({ queryKey: compilationsQueryKey })
    },
  })
}

export type CompilationUpdate = {
  title?: string
  visibility?: CompilationVisibility
}

/** Renames and/or changes the visibility of a compilation. */
export function useUpdateCompilation(id: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CompilationUpdate) =>
      api.patch<Compilation>(`/api/compilations/${id}`, input),
    onSuccess: (compilation) => cacheCompilation(queryClient, compilation),
  })
}

/** Deletes a compilation; its member courses are left intact. */
export function useDeleteCompilation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/api/compilations/${id}`),
    onSuccess: (_result, id) => {
      queryClient.removeQueries({ queryKey: compilationQueryKey(id) })
      void queryClient.invalidateQueries({ queryKey: compilationsQueryKey })
    },
  })
}

/** Appends an owned course to the compilation. */
export function useAddCompilationCourse(id: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (courseId: string) =>
      api.post<Compilation>(`/api/compilations/${id}/courses`, { courseId }),
    onSuccess: (compilation) => cacheCompilation(queryClient, compilation),
  })
}

/** Removes a member course from the compilation. */
export function useRemoveCompilationCourse(id: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (courseId: string) =>
      api.delete<Compilation>(`/api/compilations/${id}/courses/${courseId}`),
    onSuccess: (compilation) => cacheCompilation(queryClient, compilation),
  })
}

/** Reorders the compilation's members to the given course order. */
export function useReorderCompilationCourses(id: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (courseIds: string[]) =>
      api.put<Compilation>(`/api/compilations/${id}/courses/order`, {
        courseIds,
      }),
    onSuccess: (compilation) => cacheCompilation(queryClient, compilation),
  })
}

function cacheCompilation(
  queryClient: ReturnType<typeof useQueryClient>,
  compilation: Compilation,
) {
  queryClient.setQueryData(compilationQueryKey(compilation.id), compilation)
  void queryClient.invalidateQueries({ queryKey: compilationsQueryKey })
}
