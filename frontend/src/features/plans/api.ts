import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, api } from '@/shared/api/client'
import type { Goal, GoalTargetType, StudyPlan } from './types'

export const plansQueryKey = ['plans'] as const

/** Query key for one course's goal, scoped so goal writes refresh just this course. */
export function goalQueryKey(courseId: string | undefined) {
  return ['courses', courseId, 'goal'] as const
}

/** Query key for one course's study plan. */
export function planQueryKey(courseId: string | undefined) {
  return ['courses', courseId, 'plan'] as const
}

/**
 * Loads the course's active goal, mapping the "no goal yet" 404 to `null` so the form can render
 * its empty state instead of an error.
 */
export function useGoal(courseId: string | undefined) {
  return useQuery({
    queryKey: goalQueryKey(courseId),
    queryFn: async () => {
      try {
        return await api.get<Goal>(`/api/courses/${courseId}/goal`)
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null
        throw error
      }
    },
    enabled: Boolean(courseId),
  })
}

export type GoalInput = {
  targetType: GoalTargetType
  targetDate?: string
  targetPercent?: number
}

/** Creates or replaces the course's active goal. */
export function useSetGoal(courseId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: GoalInput) =>
      api.put<Goal>(`/api/courses/${courseId}/goal`, input),
    onSuccess: (goal) => {
      queryClient.setQueryData(goalQueryKey(courseId), goal)
    },
  })
}

/** Clears the course's active goal. */
export function useDeleteGoal(courseId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => api.delete<void>(`/api/courses/${courseId}/goal`),
    onSuccess: () => {
      queryClient.setQueryData(goalQueryKey(courseId), null)
    },
  })
}

/** Loads the owner's study plans across all their courses. */
export function usePlans() {
  return useQuery({
    queryKey: plansQueryKey,
    queryFn: () => api.get<StudyPlan[]>('/api/plans'),
  })
}

/** Loads the course's study plan, mapping the "no plan yet" 404 to `null`. */
export function usePlan(courseId: string | undefined) {
  return useQuery({
    queryKey: planQueryKey(courseId),
    queryFn: async () => {
      try {
        return await api.get<StudyPlan>(`/api/courses/${courseId}/plan`)
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null
        throw error
      }
    },
    enabled: Boolean(courseId),
  })
}

export type PlanInput = {
  targetDate: string
  weeklyCommitment: number
}

/** Creates or replaces the course's study plan and refreshes the owner's plan list. */
export function useCreatePlan(courseId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: PlanInput) =>
      api.post<StudyPlan>(`/api/courses/${courseId}/plan`, input),
    onSuccess: (plan) => {
      queryClient.setQueryData(planQueryKey(courseId), plan)
      invalidatePlans(queryClient)
    },
  })
}

/** Updates the course's study plan and refreshes the owner's plan list. */
export function useUpdatePlan(courseId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: PlanInput) =>
      api.patch<StudyPlan>(`/api/courses/${courseId}/plan`, input),
    onSuccess: (plan) => {
      queryClient.setQueryData(planQueryKey(courseId), plan)
      invalidatePlans(queryClient)
    },
  })
}

/** Deletes the course's study plan and refreshes the owner's plan list. */
export function useDeletePlan(courseId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => api.delete<void>(`/api/courses/${courseId}/plan`),
    onSuccess: () => {
      queryClient.setQueryData(planQueryKey(courseId), null)
      invalidatePlans(queryClient)
    },
  })
}

function invalidatePlans(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: plansQueryKey })
}
